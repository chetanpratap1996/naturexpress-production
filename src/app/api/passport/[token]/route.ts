import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { buildEudrGeoJSON } from '@/lib/geojsonUtils';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials not configured');
  return createClient(url, key);
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 });

    const supabase = getSupabaseAdmin();

    // Look up by passport_token or reference_number
    let { data: dds, error } = await supabase
      .from('dds_submissions')
      .select('*')
      .or(`passport_token.eq.${token},reference_number.eq.${token}`)
      .is('deleted_at', null)
      .maybeSingle();

    if (error && error.message?.includes('passport_token')) {
      const retry = await supabase
        .from('dds_submissions')
        .select('*')
        .eq('reference_number', token)
        .is('deleted_at', null)
        .maybeSingle();
      dds = retry.data;
      error = retry.error;
    }

    if (error || !dds) {
      return NextResponse.json({ error: 'EUDR Passport not found' }, { status: 404 });
    }

    const [{ data: operator }, { data: farmers }] = await Promise.all([
      supabase
        .from('users')
        .select('company_name, company_city, company_state, company_eori')
        .eq('id', dds.user_id)
        .single(),
      dds.shipment_id
        ? supabase
            .from('shipment_farmers')
            .select('id, farmer_name, village, district, state, gps_latitude, gps_longitude, land_area_hectares, satellite_status, deforestation_detected, satellite_checked_at, geometry_geojson, crop_type')
            .eq('shipment_id', dds.shipment_id)
            .is('deleted_at', null)
        : Promise.resolve({ data: [] }),
    ]);

    const safeFarmers = farmers ?? [];
    const geojson = dds.geojson_payload || buildEudrGeoJSON(safeFarmers, 'IN');

    return NextResponse.json({
      passport: {
        reference_number: dds.reference_number,
        status: dds.status,
        hs_code: dds.hs_code,
        net_mass_kg: dds.net_mass_kg,
        invoice_number: dds.invoice_number,
        buyer_name: dds.buyer_name,
        buyer_country: dds.buyer_country,
        created_at: dds.created_at,
        xml_content: dds.xml_content,
        operator: {
          company_name: operator?.company_name ?? 'Verified Exporter',
          location: [operator?.company_city, operator?.company_state, 'India'].filter(Boolean).join(', '),
          eori: operator?.company_eori ?? null,
        },
        farmers: safeFarmers,
        geojson,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
