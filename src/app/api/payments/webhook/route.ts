import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHmac, timingSafeEqual } from 'crypto';
import { sendFounderLeadAlert } from '@/lib/serverEmail';
import { formatINRFromPaise } from '@/lib/pricing';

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

  const isHex = /^[0-9a-fA-F]+$/.test(razorpaySignature);
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  const receivedBuf = isHex ? Buffer.from(razorpaySignature, 'hex') : Buffer.alloc(0);
  const sigValid =
    expectedBuf.length === receivedBuf.length &&
    timingSafeEqual(expectedBuf, receivedBuf);

  if (!sigValid) {
    console.error('[webhook] Invalid signature');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // ── Parse event ──────────────────────────────────────────────────────────
  let event: {
    event: string;
    payload: {
      payment?: { entity: Record<string, unknown> };
      order?:   { entity: Record<string, unknown> };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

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
      const amountCaptured = Number(payment.amount ?? 0);
      const notes = (payment.notes ?? {}) as { plan?: string; billing_period?: string; user_id?: string };

      const { data: payRow } = await supabase
        .from('payments')
        .select('id, user_id, status, amount_requested, gateway_response')
        .eq('gateway_order_id', orderId)
        .single();

      if (payRow && payRow.status !== 'captured') {
        const now = new Date().toISOString();
        await supabase.from('payments').update({
          gateway_txn_id:   paymentId,
          gateway_response: payment,
          status:           'captured',
          amount_captured:  amountCaptured,
          confirmed_at:     now,
          updated_at:       now,
        }).eq('id', payRow.id);

        // Also activate user plan in case client closed tab before /api/payments/verify ran
        const meta = (payRow.gateway_response ?? {}) as { plan?: string; billing_period?: string };
        const plan = meta.plan || notes.plan;
        const billingPeriod = meta.billing_period || notes.billing_period || 'monthly';
        const targetUserId = payRow.user_id || notes.user_id;

        if (plan && targetUserId && amountCaptured >= Number(payRow.amount_requested || 0)) {
          const ends = new Date();
          if (billingPeriod === 'annual') ends.setFullYear(ends.getFullYear() + 1);
          else if (billingPeriod === 'quarterly') ends.setMonth(ends.getMonth() + 3);
          else ends.setMonth(ends.getMonth() + 1);

          const { error: uErr } = await supabase.from('users').update({
            plan,
            billing_period: billingPeriod,
            plan_started_at: now,
            plan_ends_at: ends.toISOString(),
            checks_used_in_period: 0,
            usage_period_start: now,
            updated_at: now,
          }).eq('id', targetUserId);

          if (uErr && uErr.message?.includes('checks_used_in_period')) {
            await supabase.from('users').update({
              plan,
              billing_period: billingPeriod,
              plan_started_at: now,
              plan_ends_at: ends.toISOString(),
              updated_at: now,
            }).eq('id', targetUserId);
          }

          void sendFounderLeadAlert({
            eventType: 'Webhook Payment Captured',
            userEmail: String(payment.email ?? targetUserId),
            details: `${plan} (${billingPeriod}) — ${formatINRFromPaise(amountCaptured)} · Payment ${paymentId}`,
          });
        }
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
