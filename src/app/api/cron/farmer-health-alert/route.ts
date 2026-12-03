import { NextResponse } from 'next/server';
import { isValidCronRequest, getSupabaseAdmin } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function sendWhatsAppText(to: string, bodyText: string): Promise<boolean> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return false;

  const digits = to.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  if (normalized.length < 10) return false;

  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalized,
        type: 'text',
        text: { body: bodyText },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Monthly Free Satellite Vegetation Health Alert for Farmers
 * Gives continuous weekly/monthly value back to farmers from satellite checks already run.
 */
export async function GET(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: farmers, error } = await admin
      .from('shipment_farmers')
      .select(
        'id, farmer_name, phone, village, land_area_hectares, satellite_status, deforestation_detected, ndvi_current, kisan_passport_token, consent_data_privacy'
      )
      .not('phone', 'is', null)
      .neq('phone', '')
      .eq('consent_data_privacy', true)
      .limit(200);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eudr.naturexpress.in';
    let sent = 0;
    let skipped = 0;

    for (const f of farmers || []) {
      const acres = (Number(f.land_area_hectares || 0) * 2.47105).toFixed(2);
      const isGood = f.satellite_status === 'compliant' && !f.deforestation_detected;
      const healthNote = isGood
        ? 'Vegetation health is GOOD & Deforestation-Free status is active.'
        : 'Satellite check needs review or shows canopy stress — inspect irrigation/shade.';
      const passportLine = f.kisan_passport_token
        ? `\nView your Kisan Card & Loan Dossier: ${baseUrl}/kisan/${f.kisan_passport_token}`
        : '';

      const msg = [
        `Namaste ${f.farmer_name},`,
        `Monthly Free Farm Health Update (${f.village || 'Your Plot'} • ${acres} Acres):`,
        healthNote + passportLine,
        `Reply "CARD" anytime to get your Kisan Passport.`,
      ].join('\n\n');

      const ok = await sendWhatsAppText(String(f.phone), msg);
      if (ok) sent++;
      else skipped++;
    }

    return NextResponse.json({
      success: true,
      totalEligible: (farmers || []).length,
      sent,
      skipped,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Cron error' },
      { status: 500 }
    );
  }
}
