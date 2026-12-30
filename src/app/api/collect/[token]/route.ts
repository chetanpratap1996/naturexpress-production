import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/apiAuth';
import { verifyFarmerInviteToken } from '@/lib/farmerInviteToken';
import { checkRateLimit } from '@/lib/rateLimit';
import { parseSmartFarmerText } from '@/lib/smartFarmerParser';

export const dynamic = 'force-dynamic';

/**
 * Public metadata endpoint for /collect/[token].
 * Returns ONLY non-PII shipment label & commodity after HMAC verification.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const rl = checkRateLimit(`collect-get:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { token } = await context.params;
  const verified = verifyFarmerInviteToken(decodeURIComponent(token || ''));
  if (!verified.valid) {
    return NextResponse.json({ error: verified.reason }, { status: 401 });
  }

  return NextResponse.json({
    shipmentName: verified.payload.shipmentName || 'Export Shipment',
    productType: verified.payload.productType || 'Coffee / Agri Commodity',
    expiresAt: new Date(verified.payload.exp * 1000).toISOString(),
  });
}

/**
 * Public submission endpoint for 1-tap farmer Voice + GPS Pin intake.
 * Strictly validates HMAC signature, rate limits, GPS bounds, and inserts directly
 * into shipment_farmers as `satellite_status: 'pending'` for exporter review.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const rl = checkRateLimit(`collect-post:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a minute and retry.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const { token } = await context.params;
    const verified = verifyFarmerInviteToken(decodeURIComponent(token || ''));
    if (!verified.valid) {
      return NextResponse.json({ error: verified.reason }, { status: 401 });
    }

    const body = (await req.json()) as {
      farmerName?: string;
      village?: string;
      landAreaHa?: number | string | null;
      cropType?: string;
      gpsLatitude?: number | string | null;
      gpsLongitude?: number | string | null;
      spokenTranscript?: string;
      phone?: string;
      consentPrivacy?: boolean;
    };

    const parsedFromVoice = body.spokenTranscript?.trim()
      ? parseSmartFarmerText(body.spokenTranscript)
      : null;

    const farmerName = String(body.farmerName || parsedFromVoice?.farmerName || '').trim();
    const village = String(body.village || parsedFromVoice?.village || '').trim();
    const cropType = String(body.cropType || parsedFromVoice?.cropType || verified.payload.productType || '').trim();
    const rawArea = body.landAreaHa !== undefined && body.landAreaHa !== null && String(body.landAreaHa).trim() !== ''
      ? Number(body.landAreaHa)
      : parsedFromVoice?.landAreaHa ?? null;
    const landAreaHa = rawArea !== null && Number.isFinite(rawArea) && rawArea > 0 ? Math.round(rawArea * 10000) / 10000 : null;

    const rawLat = body.gpsLatitude !== undefined && body.gpsLatitude !== null && String(body.gpsLatitude).trim() !== ''
      ? Number(body.gpsLatitude)
      : parsedFromVoice?.gpsLatitude ?? null;
    const rawLng = body.gpsLongitude !== undefined && body.gpsLongitude !== null && String(body.gpsLongitude).trim() !== ''
      ? Number(body.gpsLongitude)
      : parsedFromVoice?.gpsLongitude ?? null;

    if (!farmerName) {
      return NextResponse.json({ error: 'Farmer name is required.' }, { status: 400 });
    }
    if (
      rawLat === null ||
      rawLng === null ||
      !Number.isFinite(rawLat) ||
      !Number.isFinite(rawLng) ||
      rawLat < -90 ||
      rawLat > 90 ||
      rawLng < -180 ||
      rawLng > 180 ||
      (rawLat === 0 && rawLng === 0)
    ) {
      return NextResponse.json({ error: 'Valid GPS location is required. Tap the GPS button while on your farm.' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    // Confirm target shipment still exists and belongs to token issuer
    const { data: shipment } = await admin
      .from('shipments')
      .select('id, user_id')
      .eq('id', verified.payload.shipmentId)
      .eq('user_id', verified.payload.userId)
      .is('deleted_at', null)
      .single();

    if (!shipment) {
      return NextResponse.json({ error: 'This shipment is no longer accepting submissions.' }, { status: 404 });
    }

    const surveyNote = parsedFromVoice?.surveyNumber ? `Sy.No ${parsedFromVoice.surveyNumber}` : null;
    const insertPayload = {
      user_id: shipment.user_id,
      shipment_id: shipment.id,
      farmer_name: farmerName.slice(0, 120),
      village: village ? village.slice(0, 120) : null,
      crop_type: cropType ? cropType.slice(0, 80) : null,
      land_area_hectares: landAreaHa,
      gps_latitude: Math.round(rawLat * 1_000_000) / 1_000_000,
      gps_longitude: Math.round(rawLng * 1_000_000) / 1_000_000,
      gps_verified: true,
      satellite_status: 'pending',
      deforestation_detected: false,
      certification: surveyNote,
    };

    const { data: inserted, error: insertErr } = await admin
      .from('shipment_farmers')
      .insert(insertPayload)
      .select('id, farmer_name, village, land_area_hectares, gps_latitude, gps_longitude')
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message || 'Could not save farm submission' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      farmer: inserted,
      requiresPolygon: landAreaHa !== null && landAreaHa > 4,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Submission failed' },
      { status: 500 }
    );
  }
}
