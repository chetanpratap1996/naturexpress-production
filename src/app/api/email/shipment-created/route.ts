import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { sendServerShipmentCreatedEmail, sendFounderLeadAlert } from '@/lib/serverEmail';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user } = auth;

    const body = await request.json();
    const { to, companyName, shipmentName, farmerCount, shipmentId } = body;

    if (!companyName || !shipmentName) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const recipient = user.email;
    if (!recipient) {
      return NextResponse.json({ error: 'Recipient email unavailable' }, { status: 400 });
    }
    if (to && String(to).trim().toLowerCase() !== recipient.toLowerCase()) {
      return NextResponse.json({ error: 'Forbidden: can only send notifications to your own account email' }, { status: 403 });
    }

    const result = await sendServerShipmentCreatedEmail({
      to: recipient,
      companyName,
      shipmentName,
      farmerCount: Number(farmerCount || 0),
      shipmentId: String(shipmentId || ''),
    });

    void sendFounderLeadAlert({
      eventType: 'Shipment Created',
      userEmail: recipient,
      companyName: String(companyName),
      details: `${shipmentName} — ${Number(farmerCount || 0)} plots`,
    });

    if (result.success) {
      return NextResponse.json({ success: true, data: result.data, simulated: result.simulated });
    }
    return NextResponse.json({ error: 'Failed to send email', details: result.error }, { status: 500 });
  } catch (error: unknown) {
    console.error('Error in shipment-created email API:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Internal error' }, { status: 500 });
  }
}
