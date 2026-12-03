import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

/**
 * Public Kisan Digital Passport API
 * Looks up a farmer by kisan_passport_token (or fallback id) and returns
 * farmer-safe profile, verified plot geometry, and their Digital Khata ledger.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = decodeURIComponent(token || '').trim();
    if (!cleanToken) {
      return NextResponse.json({ error: 'Missing passport token' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    // Look up by kisan_passport_token first
    const { data: farmer, error } = await admin
      .from('shipment_farmers')
      .select(
        'id, farmer_name, phone, village, district, state, gps_latitude, gps_longitude, land_area_hectares, plot_number, survey_number, crop_type, satellite_status, deforestation_detected, satellite_checked_at, geometry_geojson, eudr_tier, eudr_bonus_inr_per_kg, preferred_language, kisan_passport_token, consent_data_privacy, created_at'
      )
      .eq('kisan_passport_token', cleanToken)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!farmer) {
      return NextResponse.json({ error: 'Kisan Passport not found' }, { status: 404 });
    }

    const { data: ledger } = await admin
      .from('farmer_ledger_entries')
      .select(
        'id, entry_type, season, crop_name, quantity_kg, rate_inr_per_kg, bonus_inr_per_kg, total_amount_inr, buyer_name, payment_status, source_channel, receipt_number, notes, recorded_at'
      )
      .eq('farmer_id', farmer.id)
      .order('recorded_at', { ascending: false })
      .limit(100);

    return NextResponse.json({
      kisan: farmer,
      ledger: ledger || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load Kisan Passport' },
      { status: 500 }
    );
  }
}
