import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { claimCanonicalPlotAllocation } from '@/lib/canonicalPlotRegistry';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { data, error } = await supabase
      .from('canonical_plots')
      .select('canonical_token, harvest_season, commodity, area_ha, seasonal_capacity_kg, claimed_kg, status, updated_at')
      .eq('owner_user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50);

    if (error) {
      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        error.message?.includes('does not exist') ||
        error.message?.includes('schema cache')
      ) {
        return NextResponse.json({ plots: [], tableMissing: true });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ plots: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json()) as {
      lat?: number;
      lng?: number;
      areaHa?: number;
      commodity?: string;
      requestedKg?: number;
      harvestSeason?: string;
      ndviCurrent?: number;
    };

    if (typeof body.lat !== 'number' || typeof body.lng !== 'number' || !body.areaHa || !body.requestedKg) {
      return NextResponse.json({ error: 'lat, lng, areaHa, and requestedKg are required' }, { status: 400 });
    }

    const result = await claimCanonicalPlotAllocation(supabase, {
      userId: user.id,
      lat: body.lat,
      lng: body.lng,
      areaHa: body.areaHa,
      commodity: body.commodity || 'Coffee',
      requestedKg: body.requestedKg,
      harvestSeason: body.harvestSeason,
      ndviCurrent: body.ndviCurrent,
    });

    return NextResponse.json(result, { status: result.allowed ? 200 : 409 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
