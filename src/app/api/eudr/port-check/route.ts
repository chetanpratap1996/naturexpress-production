import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { inferHsCodeFromProduct } from '@/lib/eudrCatalog';

export const dynamic = 'force-dynamic';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase configuration missing');
  }
  return createClient(url, key);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { shipmentId, hsCode, netMassKg, originCountry } = body as {
      shipmentId?: string;
      hsCode?: string;
      netMassKg?: number;
      originCountry?: string;
    };

    if (!shipmentId) {
      return NextResponse.json({ error: 'shipmentId is required' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data: shipment, error: shipErr } = await supabase
      .from('shipments')
      .select('id,product_type,total_weight_kg,net_weight_kg,origin_country')
      .eq('id', shipmentId)
      .single();

    if (shipErr || !shipment) {
      return NextResponse.json({ error: 'Shipment not found' }, { status: 404 });
    }

    const { data: plots } = await supabase
      .from('shipment_farmers')
      .select(
        'id,farmer_name,gps_latitude,gps_longitude,land_area_hectares,geometry_geojson,satellite_status,deforestation_detected,ndvi_2020,ndvi_current,yield_kg,legality_status'
      )
      .eq('shipment_id', shipmentId)
      .is('deleted_at', null);

    let legalityDocsCount = 0;
    try {
      const { count } = await supabase
        .from('legality_documents')
        .select('id', { count: 'exact', head: true })
        .eq('shipment_id', shipmentId);
      legalityDocsCount = count || 0;
    } catch {
      // Table may not be migrated yet in dev environments; non-fatal
      legalityDocsCount = 0;
    }

    const effectiveHs = hsCode || inferHsCodeFromProduct(shipment.product_type);
    const effectiveMass = Number(netMassKg ?? shipment.net_weight_kg ?? shipment.total_weight_kg ?? 0);
    const effectiveOrigin = originCountry || shipment.origin_country || 'IN';

    const report = runPortBlockSimulation({
      originCountry: effectiveOrigin,
      hsCode: effectiveHs,
      netMassKg: effectiveMass,
      plots: plots ?? [],
      legalityDocsCount,
    });

    return NextResponse.json({ report });
  } catch (err) {
    console.error('[api/eudr/port-check] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Port check failed' },
      { status: 500 }
    );
  }
}
