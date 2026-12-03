import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ── Plan price map (paise — Razorpay uses smallest currency unit) ─────────────
const PLAN_PRICES: Record<string, Record<string, number>> = {
  Growth:     { quarterly: 2499900 }, // ₹24,999/quarter
  Pro:        { annual: 8900000 },    // ₹89,000/year
  Enterprise: { annual: 0 },          // custom — handled via sales
};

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
    const { plan, billing_period } = body as { plan: string; billing_period: 'quarterly' | 'annual' };

    if (!plan || (billing_period !== 'quarterly' && billing_period !== 'annual')) {
      return NextResponse.json({ error: 'Valid plan and billing_period (quarterly | annual) are required' }, { status: 400 });
    }
    if (!PLAN_PRICES[plan] || !(billing_period in PLAN_PRICES[plan])) {
      return NextResponse.json({ error: 'Invalid plan or billing period' }, { status: 400 });
    }

    const amount = PLAN_PRICES[plan][billing_period];
    if (amount === 0) {
      return NextResponse.json({ error: 'Contact sales for Enterprise pricing' }, { status: 400 });
    }

    // ── Get user profile for receipt + prefill ───────────────────────────────
    const { data: profile } = await supabase
      .from('users')
      .select('company_name, company_phone')
      .eq('id', user.id)
      .single();

    // ── Create Razorpay order ─────────────────────────────────────────────────
    const razorpayKeyId     = process.env.RAZORPAY_KEY_ID!;
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET!;

    const receiptId = `nx_${user.id.slice(0, 8)}_${Date.now().toString(36)}`;

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Basic ' + Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64'),
      },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: receiptId,
        notes: {
          user_id:        user.id,
          plan,
          billing_period,
          company_name:   profile?.company_name ?? '',
        },
      }),
    });

    if (!rzpRes.ok) {
      const errBody = await rzpRes.json();
      console.error('[razorpay/create-order] Razorpay error:', errBody);
      return NextResponse.json(
        { error: errBody?.error?.description ?? 'Failed to create Razorpay order' },
        { status: 502 },
      );
    }

    const rzpOrder = await rzpRes.json();

    // ── Pre-create payment row in DB (status: initiated) ─────────────────────
    await supabase.from('payments').insert({
      user_id:           user.id,
      gateway:           'razorpay',
      gateway_order_id:  rzpOrder.id,
      gateway_response:  { plan, billing_period, receipt: receiptId },
      status:            'initiated',
      currency:          'INR',
      amount_requested:  amount,
      payment_type:      'subscription',
    });

    return NextResponse.json({
      razorpay_order_id: rzpOrder.id,
      amount,
      currency:          'INR',
      key_id:            razorpayKeyId,
      prefill: {
        name:    profile?.company_name ?? '',
        email:   user.email ?? '',
        contact: profile?.company_phone ?? '',
      },
      plan,
      billing_period,
    });
  } catch (err) {
    console.error('[razorpay/create-order] Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
