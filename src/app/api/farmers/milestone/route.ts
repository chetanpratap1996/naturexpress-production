import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { buildWhatsAppDeepLink } from '@/lib/whatsappDeepLink';

export const dynamic = 'force-dynamic';

/**
 * Step 5: Close the Money Loop
 * Upgrades verified farmers in an exported shipment to "Gold" EUDR Tier,
 * records optional EUDR bonus, and generates/sends WhatsApp export milestone messages.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { user, supabase: admin } = auth;

  try {
    const body = await req.json();
    const { shipmentId, referenceNumber, buyerCountry, bonusInrPerKg } = body as {
      shipmentId?: string;
      referenceNumber?: string;
      buyerCountry?: string;
      bonusInrPerKg?: number;
    };

    if (!shipmentId) {
      return NextResponse.json({ error: 'shipmentId is required' }, { status: 400 });
    }
    const { data: farmers, error } = await admin
      .from('shipment_farmers')
      .select('id, farmer_name, phone, village, land_area_hectares, satellite_status, deforestation_detected, kisan_passport_token, eudr_bonus_inr_per_kg')
      .eq('shipment_id', shipmentId)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const verifiedFarmers = (farmers || []).filter(
      (f) => f.satellite_status === 'compliant' && !f.deforestation_detected
    );

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eudr.naturexpress.in';
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    const notifications: Array<{
      farmerId: string;
      farmerName: string;
      phone: string | null;
      waDeepLink: string;
      cloudSent: boolean;
    }> = [];

    for (const f of verifiedFarmers) {
      const token =
        f.kisan_passport_token || crypto.randomUUID().replace(/-/g, '').slice(0, 24);
      const effectiveBonus =
        bonusInrPerKg !== undefined && bonusInrPerKg >= 0
          ? Number(bonusInrPerKg)
          : Number(f.eudr_bonus_inr_per_kg || 0);

      await admin
        .from('shipment_farmers')
        .update({
          eudr_tier: 'Gold',
          eudr_bonus_inr_per_kg: effectiveBonus,
          kisan_passport_token: token,
        })
        .eq('id', f.id)
        .eq('user_id', user.id);

      const msg = [
        `Namaste ${f.farmer_name},`,
        `Congratulations! Your farm plot (${f.village || 'India'}) passed EUDR verification and is part of a European export shipment${referenceNumber ? ` (Ref: ${referenceNumber})` : ''}${buyerCountry ? ` to ${buyerCountry}` : ''}.`,
        `Your farm is now upgraded to GOLD VERIFIED EUDR SUPPLIER${effectiveBonus > 0 ? ` (+₹${effectiveBonus}/kg EUDR Bonus)` : ''}.`,
        `View your Kisan Passport & Bank Loan Dossier:\n${baseUrl}/kisan/${token}`,
      ].join('\n\n');

      let cloudSent = false;
      if (accessToken && phoneNumberId && f.phone) {
        const digits = String(f.phone).replace(/\D/g, '');
        const normalized = digits.length === 10 ? `91${digits}` : digits;
        if (normalized.length >= 10) {
          try {
            const res = await fetch(
              `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  messaging_product: 'whatsapp',
                  to: normalized,
                  type: 'text',
                  text: { body: msg },
                }),
                signal: AbortSignal.timeout(8_000),
              }
            );
            cloudSent = res.ok;
          } catch {
            cloudSent = false;
          }
        }
      }

      notifications.push({
        farmerId: f.id,
        farmerName: f.farmer_name,
        phone: f.phone,
        waDeepLink: buildWhatsAppDeepLink({ phone: f.phone, text: msg }),
        cloudSent,
      });
    }

    return NextResponse.json({
      upgradedCount: verifiedFarmers.length,
      notifications,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Milestone update failed' },
      { status: 500 }
    );
  }
}
