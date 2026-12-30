import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { createFarmerInviteToken } from '@/lib/farmerInviteToken';
import { buildWhatsAppDeepLink } from '@/lib/whatsappDeepLink';

export const dynamic = 'force-dynamic';

/**
 * Authenticated endpoint to generate a 14-day signed public Voice + GPS link
 * for a specific shipment. Farmers do NOT need an account to submit through it.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { id: shipmentId } = await context.params;
    if (!shipmentId) {
      return NextResponse.json({ error: 'Shipment ID is required' }, { status: 400 });
    }

    // Verify ownership strictly before signing any invite link
    const { data: shipment, error } = await auth.supabase
      .from('shipments')
      .select('id, shipment_name, product_type, user_id')
      .eq('id', shipmentId)
      .eq('user_id', auth.user.id)
      .is('deleted_at', null)
      .single();

    if (error || !shipment) {
      return NextResponse.json({ error: 'Shipment not found or access denied' }, { status: 404 });
    }

    const token = createFarmerInviteToken({
      shipmentId: shipment.id,
      userId: auth.user.id,
      shipmentName: shipment.shipment_name || undefined,
      productType: shipment.product_type || undefined,
      ttlSeconds: 14 * 24 * 60 * 60,
    });

    const origin =
      req.headers.get('origin') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'https://eudr.naturexpress.in';
    const cleanOrigin = origin.replace(/\/+$/, '');
    const url = `${cleanOrigin}/collect/${encodeURIComponent(token)}`;

    const whatsappMessage = [
      `Namaste!`,
      `Please tap this secure link while standing on your farm to share your Name & Farm Location for EU export verification${shipment.shipment_name ? ` (${shipment.shipment_name})` : ''}:`,
      url,
      `No login needed — just tap the big green button, speak your name & area in Kannada / Hindi / Tamil / Malayalam / English, and submit.`,
    ].join('\n\n');

    return NextResponse.json({
      token,
      url,
      whatsappUrl: buildWhatsAppDeepLink({ text: whatsappMessage }),
      expiresInDays: 14,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create voice intake link' },
      { status: 500 }
    );
  }
}
