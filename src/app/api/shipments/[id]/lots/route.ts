import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials not configured');
  return createClient(url, key);
}

async function authenticate(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  const supabase = getSupabaseAdmin();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return { user, supabase };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id: shipmentId } = await params;

    const { data, error } = await ctx.supabase
      .from('shipment_lots')
      .select('*, shipment_farmers(farmer_name, village, satellite_status)')
      .eq('shipment_id', shipmentId)
      .eq('user_id', ctx.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return NextResponse.json({ lots: [], tableMissing: true });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ lots: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id: shipmentId } = await params;

    const body = (await req.json()) as {
      farmer_id?: string | null;
      lot_code: string;
      green_coffee_kg: number;
      harvest_date?: string | null;
      curing_house?: string | null;
    };

    if (!body.lot_code?.trim() || !body.green_coffee_kg || body.green_coffee_kg <= 0) {
      return NextResponse.json({ error: 'lot_code and positive green_coffee_kg are required' }, { status: 400 });
    }

    // Verify shipment ownership
    const { data: ship } = await ctx.supabase
      .from('shipments')
      .select('id')
      .eq('id', shipmentId)
      .eq('user_id', ctx.user.id)
      .single();
    if (!ship) return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });

    const { data: inserted, error } = await ctx.supabase
      .from('shipment_lots')
      .insert({
        user_id: ctx.user.id,
        shipment_id: shipmentId,
        farmer_id: body.farmer_id || null,
        lot_code: body.lot_code.trim(),
        green_coffee_kg: Number(body.green_coffee_kg),
        harvest_date: body.harvest_date || null,
        curing_house: body.curing_house?.trim() || null,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Recalculate mass-balance share_pct across all lots in this shipment
    const { data: allLots } = await ctx.supabase
      .from('shipment_lots')
      .select('id, green_coffee_kg')
      .eq('shipment_id', shipmentId);

    if (allLots && allLots.length > 0) {
      const totalKg = allLots.reduce((s, l) => s + Number(l.green_coffee_kg || 0), 0);
      if (totalKg > 0) {
        await Promise.all(
          allLots.map(l =>
            ctx.supabase
              .from('shipment_lots')
              .update({ share_pct: Math.round((Number(l.green_coffee_kg) / totalKg) * 10000) / 100 })
              .eq('id', l.id)
          )
        );
      }
    }

    return NextResponse.json({ lot: inserted });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id: shipmentId } = await params;
    const lotId = new URL(req.url).searchParams.get('lotId');
    if (!lotId) return NextResponse.json({ error: 'lotId is required' }, { status: 400 });

    const { error } = await ctx.supabase
      .from('shipment_lots')
      .delete()
      .eq('id', lotId)
      .eq('shipment_id', shipmentId)
      .eq('user_id', ctx.user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
