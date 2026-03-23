import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHmac } from 'crypto';

// ── Plan duration helper ──────────────────────────────────────────────────────
function planEndsAt(billingPeriod: string): string {
  const d = new Date();
  if (billingPeriod === 'annual') {
    d.setFullYear(d.getFullYear() + 1);
  } else {
    d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString();
}

export async function POST(req: NextRequest) {
  try {
    // ── Auth: verify Supabase JWT ────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.slice(7);

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ── Parse body ───────────────────────────────────────────────────────────
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      plan,
      billing_period,
    } = body as {
      razorpay_order_id:  string;
      razorpay_payment_id: string;
      razorpay_signature: string;
      plan:               string;
      billing_period:     string;
    };

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan || !billing_period) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // ── Verify Razorpay signature (HMAC-SHA256) ───────────────────────────────
    // Razorpay signs: razorpay_order_id + "|" + razorpay_payment_id
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;
    const expectedSig = createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      console.error('[razorpay/verify] Signature mismatch', {
        expected: expectedSig,
        received: razorpay_signature,
      });
      return NextResponse.json({ error: 'Payment verification failed — invalid signature' }, { status: 400 });
    }

    // ── Signature valid — activate plan ──────────────────────────────────────
    const now = new Date().toISOString();
    const endsAt = planEndsAt(billing_period);

    const { error: userErr } = await supabase.from('users').update({
      plan,
      billing_period,
      plan_started_at: now,
      plan_ends_at:    endsAt,
      updated_at:      now,
    }).eq('id', user.id);

    if (userErr) {
      console.error('[razorpay/verify] Failed to update user plan:', userErr);
      return NextResponse.json({ error: 'Plan activation failed' }, { status: 500 });
    }

    // ── Update payment row ────────────────────────────────────────────────────
    await supabase.from('payments')
      .update({
        gateway_txn_id:    razorpay_payment_id,
        gateway_response:  { razorpay_order_id, razorpay_payment_id, razorpay_signature },
        status:            'captured',
        confirmed_at:      now,
        updated_at:        now,
      })
      .eq('gateway_order_id', razorpay_order_id)
      .eq('user_id', user.id);

    // ── Audit log ─────────────────────────────────────────────────────────────
    await supabase.from('audit_log').insert({
      user_id:    user.id,
      action:     'PLAN_UPGRADED',
      table_name: 'users',
      record_id:  user.id,
      new_values: {
        plan,
        billing_period,
        razorpay_order_id,
        razorpay_payment_id,
        plan_ends_at: endsAt,
      },
    });

    return NextResponse.json({ success: true, plan, billing_period, plan_ends_at: endsAt });
  } catch (err) {
    console.error('[razorpay/verify] Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
