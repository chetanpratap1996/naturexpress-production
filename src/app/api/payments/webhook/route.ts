import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHmac } from 'crypto';

// Razorpay sends X-Razorpay-Signature header for webhook verification
// Secret is set in your Razorpay Dashboard → Settings → Webhooks

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  // ── Verify webhook signature ──────────────────────────────────────────────
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('[webhook] RAZORPAY_WEBHOOK_SECRET not set');
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
  }

  const razorpaySignature = req.headers.get('x-razorpay-signature');
  if (!razorpaySignature) {
    return NextResponse.json({ error: 'Missing signature header' }, { status: 400 });
  }

  const expectedSig = createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (expectedSig !== razorpaySignature) {
    console.error('[webhook] Invalid signature');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // ── Parse event ──────────────────────────────────────────────────────────
  const event = JSON.parse(rawBody) as {
    event: string;
    payload: {
      payment?: { entity: Record<string, unknown> };
      order?:   { entity: Record<string, unknown> };
    };
  };

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  console.log('[webhook] Received event:', event.event);

  // ── Handle events ────────────────────────────────────────────────────────
  switch (event.event) {

    case 'payment.captured': {
      const payment = event.payload.payment?.entity;
      if (!payment) break;

      const orderId = payment.order_id as string;
      const paymentId = payment.id as string;
      const amountCaptured = payment.amount as number;

      // Find the payment row by gateway_order_id
      const { data: payRow } = await supabase
        .from('payments')
        .select('id, user_id, status')
        .eq('gateway_order_id', orderId)
        .single();

      if (payRow && payRow.status !== 'captured') {
        await supabase.from('payments').update({
          gateway_txn_id:   paymentId,
          gateway_response: payment,
          status:           'captured',
          amount_captured:  amountCaptured,
          confirmed_at:     new Date().toISOString(),
          updated_at:       new Date().toISOString(),
        }).eq('id', payRow.id);
      }
      break;
    }

    case 'payment.failed': {
      const payment = event.payload.payment?.entity;
      if (!payment) break;

      const orderId = payment.order_id as string;
      await supabase.from('payments').update({
        gateway_response: payment,
        status:           'failed',
        failed_at:        new Date().toISOString(),
        updated_at:       new Date().toISOString(),
      }).eq('gateway_order_id', orderId);
      break;
    }

    case 'refund.created':
    case 'refund.processed': {
      const payment = event.payload.payment?.entity;
      if (!payment) break;

      const orderId = payment.order_id as string;
      await supabase.from('payments').update({
        status:      'refunded',
        refunded_at: new Date().toISOString(),
        updated_at:  new Date().toISOString(),
      }).eq('gateway_order_id', orderId);
      break;
    }

    default:
      // Acknowledge but ignore unhandled events
      break;
  }

  // Razorpay expects 200 within 5 seconds
  return NextResponse.json({ received: true });
}
