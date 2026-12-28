import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/apiAuth';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

/**
 * Public Kisan Digital Passport API
 * Looks up a farmer by kisan_passport_token (or fallback id) and returns
 * farmer-safe profile, verified plot geometry, and their Digital Khata ledger.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rl = checkRateLimit(`kisan:${ip}`, 60, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const { token } = await context.params;
    const cleanToken = decodeURIComponent(token || '').trim();
    if (!cleanToken) {
      return NextResponse.json({ error: 'Missing passport token' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    // Look up active, non-deleted farmer by kisan_passport_token
    const { data: farmer, error } = await admin
      .from('shipment_farmers')
      .select(
        'id, farmer_name, phone, village, district, state, land_area_hectares, crop_type, satellite_status, deforestation_detected, satellite_checked_at, eudr_tier, eudr_bonus_inr_per_kg, preferred_language, kisan_passport_token, consent_data_privacy, created_at'
      )
      .eq('kisan_passport_token', cleanToken)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!farmer) {
      return NextResponse.json({ error: 'Kisan Passport not found' }, { status: 404 });
    }
    if (farmer.consent_data_privacy === false) {
      return NextResponse.json({ error: 'Farmer has withdrawn public passport sharing consent' }, { status: 403 });
    }

    const { data: ledger } = await admin
      .from('farmer_ledger_entries')
      .select(
        'id, entry_type, season, crop_name, quantity_kg, payment_status, source_channel, receipt_number, recorded_at'
      )
      .eq('farmer_id', farmer.id)
      .order('recorded_at', { ascending: false })
      .limit(100);

    const maskedFarmer = {
      ...farmer,
      phone: farmer.phone ? `••••••${String(farmer.phone).slice(-4)}` : null,
    };

    return NextResponse.json({
      kisan: maskedFarmer,
      ledger: ledger || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load Kisan Passport' },
      { status: 500 }
    );
  }
}
