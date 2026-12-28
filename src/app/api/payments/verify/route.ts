import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { requireAuth } from '@/lib/apiAuth';
import { getSelfServeAmountPaise, formatINRFromPaise } from '@/lib/pricing';
import { sendFounderLeadAlert } from '@/lib/serverEmail';

function planEndsAt(billingPeriod: string): string {
  const d = new Date();
  if (billingPeriod === 'annual') {
    d.setFullYear(d.getFullYear() + 1);
  } else if (billingPeriod === 'quarterly') {
    d.setMonth(d.getMonth() + 3);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString();
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body as {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    };

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: 'Payment gateway not configured' }, { status: 500 });
    }

    // ── 1. Verify Razorpay HMAC-SHA256 signature ─────────────────────────────
    const expectedSig = createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const isHex = /^[0-9a-fA-F]+$/.test(razorpay_signature);
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    const receivedBuf = isHex ? Buffer.from(razorpay_signature, 'hex') : Buffer.alloc(0);
    if (expectedBuf.length !== receivedBuf.length || !timingSafeEqual(expectedBuf, receivedBuf)) {
      return NextResponse.json({ error: 'Payment verification failed — invalid signature' }, { status: 400 });
    }

    // ── 2. Load the server-created order record (never trust client plan/period) ─
    const { data: payRow, error: payErr } = await supabase
      .from('payments')
      .select('id, user_id, status, amount_requested, gateway_response')
      .eq('gateway_order_id', razorpay_order_id)
      .eq('user_id', user.id)
      .single();

    if (payErr || !payRow) {
      return NextResponse.json({ error: 'Order record not found for this user' }, { status: 404 });
    }

    const meta = (payRow.gateway_response ?? {}) as { plan?: string; billing_period?: string };
    let verifiedPlan = meta.plan;
    let verifiedPeriod = meta.billing_period as 'quarterly' | 'annual' | 'monthly' | undefined;

    // Fallback: fetch order notes directly from Razorpay if not stored in metadata
    if (!verifiedPlan || !verifiedPeriod) {
      const keyId = process.env.RAZORPAY_KEY_ID;
      if (keyId) {
        const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpay_order_id)}`, {
          headers: { Authorization: 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64') },
        });
        if (orderRes.ok) {
          const rzpOrder = await orderRes.json();
          verifiedPlan = rzpOrder?.notes?.plan;
          verifiedPeriod = rzpOrder?.notes?.billing_period;
        }
      }
    }

    const expectedAmount = verifiedPlan && verifiedPeriod
      ? getSelfServeAmountPaise(verifiedPlan, verifiedPeriod)
      : null;
    if (!verifiedPlan || !verifiedPeriod || !expectedAmount) {
      return NextResponse.json({ error: 'Unable to verify purchased plan for this order' }, { status: 400 });
    }

    if (Number(payRow.amount_requested) !== expectedAmount) {
      return NextResponse.json({ error: 'Order amount mismatch' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const endsAt = planEndsAt(verifiedPeriod);

    // ── 3. Activate plan & reset usage period idempotently ────────────────────
    let { error: userErr } = await supabase
      .from('users')
      .update({
        plan: verifiedPlan,
        billing_period: verifiedPeriod,
        plan_started_at: now,
        plan_ends_at: endsAt,
        checks_used_in_period: 0,
        usage_period_start: now,
        updated_at: now,
      })
      .eq('id', user.id);

    if (userErr && userErr.message?.includes('checks_used_in_period')) {
      const retry = await supabase
        .from('users')
        .update({
          plan: verifiedPlan,
          billing_period: verifiedPeriod,
          plan_started_at: now,
          plan_ends_at: endsAt,
          updated_at: now,
        })
        .eq('id', user.id);
      userErr = retry.error;
    }

    if (userErr) {
      return NextResponse.json({ error: 'Plan activation failed' }, { status: 500 });
    }

    if (payRow.status !== 'captured') {
      await supabase
        .from('payments')
        .update({
          gateway_txn_id: razorpay_payment_id,
          gateway_response: {
            plan: verifiedPlan,
            billing_period: verifiedPeriod,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
          },
          status: 'captured',
          amount_captured: expectedAmount,
          confirmed_at: now,
          updated_at: now,
        })
        .eq('id', payRow.id);

      await supabase.from('audit_log').insert({
        user_id: user.id,
        action: 'PLAN_UPGRADED',
        table_name: 'users',
        record_id: user.id,
        new_values: {
          plan: verifiedPlan,
          billing_period: verifiedPeriod,
          razorpay_order_id,
          razorpay_payment_id,
          plan_ends_at: endsAt,
        },
      });

      void sendFounderLeadAlert({
        eventType: 'Payment Captured',
        userEmail: user.email ?? '',
        details: `${verifiedPlan} (${verifiedPeriod}) — ${formatINRFromPaise(expectedAmount)} · Payment ${razorpay_payment_id}`,
      });
    }

    return NextResponse.json({
      success: true,
      plan: verifiedPlan,
      billing_period: verifiedPeriod,
      plan_ends_at: endsAt,
    });
  } catch (err) {
    console.error('[razorpay/verify] Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
