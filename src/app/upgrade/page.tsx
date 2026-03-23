'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── Plan definitions — single source of truth (mirrors plan_pricing table) ──
const PLANS = [
  {
    key:     'Free' as const,
    label:   'Free',
    color:   '#64748b',
    accentBg:'#f8fafc',
    border:  '#e2e8f0',
    priceMonthly: 0,
    priceAnnual:  0,
    desc:    'Try NatureXpress — no card required',
    features: [
      { text: '3 shipments', included: true },
      { text: '50 farmers total', included: true },
      { text: '10 satellite checks / month', included: true },
      { text: '3 DDS statements', included: true },
      { text: 'Compliance dashboard', included: true },
      { text: 'Farm map view', included: true },
      { text: 'Bulk CSV import', included: false },
      { text: 'AI compliance advisor', included: false },
      { text: 'Compliance certificate PDF', included: false },
      { text: 'Supplier self-service portal', included: false },
    ],
    cta: 'Current plan',
    ctaStyle: 'muted' as const,
  },
  {
    key:     'Pro' as const,
    label:   'Pro',
    popular: true,
    color:   '#7c3aed',
    accentBg:'#faf5ff',
    border:  '#ddd6fe',
    priceMonthly: 2999,
    priceAnnual:  28790, // ₹28,790/yr = ₹2,399/mo effective (20% off)
    desc:    'For exporters serious about EUDR compliance',
    features: [
      { text: '200 shipments', included: true },
      { text: '5,000 farmers total', included: true },
      { text: '2,000 satellite checks / month', included: true },
      { text: '200 DDS statements', included: true },
      { text: 'Compliance dashboard', included: true },
      { text: 'Farm map + realtime tracking', included: true },
      { text: 'Bulk CSV import', included: true },
      { text: 'AI compliance advisor (Claude)', included: true },
      { text: 'Compliance certificate PDF', included: true },
      { text: 'Supplier self-service portal', included: true },
    ],
    cta: 'Upgrade to Pro',
    ctaStyle: 'pro' as const,
  },
  {
    key:     'Enterprise' as const,
    label:   'Enterprise',
    color:   '#d97706',
    accentBg:'#fffbeb',
    border:  '#fde68a',
    priceMonthly: null,
    priceAnnual:  null,
    desc:    'For large exporters and compliance teams',
    features: [
      { text: 'Unlimited shipments', included: true },
      { text: 'Unlimited farmers', included: true },
      { text: 'Unlimited satellite checks', included: true },
      { text: 'Unlimited DDS statements', included: true },
      { text: 'Everything in Pro', included: true },
      { text: 'Custom integrations & API', included: true },
      { text: 'Dedicated account manager', included: true },
      { text: 'SLA guarantee', included: true },
      { text: 'Audit-ready compliance reports', included: true },
      { text: 'White-label option', included: true },
    ],
    cta: 'Contact sales',
    ctaStyle: 'enterprise' as const,
  },
];

// ─── Feature comparison rows ──────────────────────────────────────────────────
const COMPARISON = [
  { label: 'Shipments per account',    vals: ['3', '200', 'Unlimited'] },
  { label: 'Farmers total',            vals: ['50', '5,000', 'Unlimited'] },
  { label: 'Satellite checks / month', vals: ['10', '2,000', 'Unlimited'] },
  { label: 'DDS statements',           vals: ['3', '200', 'Unlimited'] },
  { label: 'Bulk CSV import',          vals: [false, true,   true] },
  { label: 'AI compliance advisor',    vals: [false, true,   true] },
  { label: 'Certificate PDF',          vals: [false, true,   true] },
  { label: 'Supplier portal',          vals: [false, true,   true] },
  { label: 'Farm map',                 vals: [true,  true,   true] },
  { label: 'Priority support',         vals: [false, false,  true] },
  { label: 'Dedicated account manager',vals: [false, false,  true] },
  { label: 'SLA guarantee',            vals: [false, false,  true] },
];

// ─── SVG icons ────────────────────────────────────────────────────────────────
const IcoCheck = ({ color = '#22c55e' }: { color?: string }) => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
);
const IcoLock = () => (
  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
);
const IcoStar = () => (
  <svg width="12" height="12" fill="#f59e0b" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
);

export default function UpgradePage() {
  const router  = useRouter();
  const { user, refreshUser } = useApp();
  const [annual, setAnnual]   = useState(false);
  const [paying, setPaying]   = useState<string | null>(null);
  const [payErr, setPayErr]   = useState<string | null>(null);

  // ── Load Razorpay checkout script on mount (must be before any early return) ─
  useEffect(() => {
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) return;
    const script = document.createElement('script');
    script.id  = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => { script.remove(); };
  }, []);

  if (!user) return null;

  const currentPlan = (user.plan ?? 'Free') as string;

  async function handleUpgrade(planKey: string) {
    if (planKey === 'Enterprise') {
      window.open('mailto:sales@naturexpress.in?subject=Enterprise+Plan+Enquiry&body=Hi+NatureXpress+team,+I+would+like+to+learn+more+about+the+Enterprise+plan.', '_blank');
      return;
    }
    if (planKey === 'Free' || planKey === currentPlan) return;
    if (!user?.id) return;

    setPaying(planKey); setPayErr(null);
    try {
      // ── Step 1: Get Supabase session token ─────────────────────────────
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Session expired. Please log in again.');

      // ── Step 2: Create Razorpay order (server-side) ────────────────────
      const orderRes = await fetch('/api/payments/create-order', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          Authorization:   `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ plan: planKey, billing_period: annual ? 'annual' : 'monthly' }),
      });

      if (!orderRes.ok) {
        const errData = await orderRes.json().catch(() => ({}));
        throw new Error(errData.error ?? 'Failed to initiate payment. Please try again.');
      }

      const orderData = await orderRes.json() as {
        razorpay_order_id: string;
        amount:            number;
        currency:          string;
        key_id:            string;
        prefill:           { name: string; email: string; contact: string };
        plan:              string;
        billing_period:    string;
      };

      // ── Step 3: Open Razorpay checkout modal ───────────────────────────
      const billingLabel = annual ? 'Annual' : 'Monthly';

      await new Promise<void>((resolve, reject) => {
        const options = {
          key:      orderData.key_id,
          amount:   orderData.amount,
          currency: orderData.currency,
          name:     'NatureXpress EUDR',
          description: `${planKey} Plan – ${billingLabel} Subscription`,
          image:    '/images/NatureXpress _EUDR_logo.png',
          order_id: orderData.razorpay_order_id,
          prefill:  orderData.prefill,
          notes: {
            plan:           planKey,
            billing_period: annual ? 'annual' : 'monthly',
          },
          theme: { color: '#1a56db' },
          modal: {
            ondismiss: () => {
              setPaying(null);
              reject(new Error('DISMISSED'));
            },
          },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id:   string;
            razorpay_signature:  string;
          }) => {
            try {
              // ── Step 4: Verify signature + activate plan (server-side) ──
              const verifyRes = await fetch('/api/payments/verify', {
                method:  'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization:  `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id:   response.razorpay_order_id,
                  razorpay_signature:  response.razorpay_signature,
                  plan:                planKey,
                  billing_period:      annual ? 'annual' : 'monthly',
                }),
              });

              if (!verifyRes.ok) {
                const errData = await verifyRes.json().catch(() => ({}));
                reject(new Error(errData.error ?? 'Payment verification failed.'));
                return;
              }

              await refreshUser(); // Update AppContext so plan change reflects immediately
              resolve();
            } catch (err) {
              reject(err);
            }
          },
        };

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', (resp: { error: { description: string } }) => {
          reject(new Error(resp.error?.description ?? 'Payment failed'));
        });
        rzp.open();
      });

      // ── Payment + verification succeeded ────────────────────────────────
      router.push('/dashboard?upgraded=1');

    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'DISMISSED') {
        // User closed the modal — not an error, just reset state
        return;
      }
      setPayErr(err instanceof Error ? err.message : 'Payment failed. Please try again.');
    } finally {
      setPaying(null);
    }
  }

  const annualSavingsPct = 20;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px', position: 'sticky', top: 0, zIndex: 30, boxShadow: '0 1px 4px rgba(15,23,42,0.06)' }}>
        <div style={{ maxWidth: 1160, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>Plans & Pricing</h1>
            <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Current plan: <strong style={{ color: '#1a56db' }}>{currentPlan}</strong></p>
          </div>
          <button onClick={() => router.push('/dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '8px 16px', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
            ← Dashboard
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1160, margin: '0 auto', padding: '40px 32px' }}>

        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.12em', margin: '0 0 12px' }}>
            EUDR Compliance Platform · Indian Exporters
          </p>
          <h2 style={{ fontSize: 36, fontWeight: 900, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Simple, transparent pricing
          </h2>
          <p style={{ fontSize: 16, color: '#64748b', margin: '0 0 28px', maxWidth: 520, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
            Start free. Upgrade when you need more capacity.<br />No per-shipment fees. No surprises.
          </p>

          {/* Billing toggle */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 50, padding: '6px 8px 6px 18px' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#94a3b8' : '#0f172a' }}>Monthly</span>
            <button onClick={() => setAnnual(a => !a)}
              style={{ width: 44, height: 24, borderRadius: 50, background: annual ? '#7c3aed' : '#e2e8f0', border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
              <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: annual ? 23 : 3, transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#0f172a' : '#94a3b8' }}>Annual</span>
              <span style={{ fontSize: 11, fontWeight: 800, color: '#16a34a', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 20 }}>
                Save {annualSavingsPct}%
              </span>
            </div>
          </div>
        </div>

        {/* ── Plan cards ───────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginBottom: 56, alignItems: 'start' }}>
          {PLANS.map(plan => {
            const isCurrent = currentPlan === plan.key;
            const isUpgrade = ['Free','Basic','Pro','Enterprise'].indexOf(plan.key) > ['Free','Basic','Pro','Enterprise'].indexOf(currentPlan);
            const price = annual ? plan.priceAnnual : plan.priceMonthly;
            const isLoading = paying === plan.key;

            return (
              <div key={plan.key} style={{
                background: '#fff',
                border: `2px solid ${isCurrent ? plan.color : plan.popular ? plan.border : '#e2e8f0'}`,
                borderRadius: 20,
                overflow: 'hidden',
                position: 'relative',
                boxShadow: plan.popular ? '0 8px 40px rgba(124,58,237,0.14)' : '0 1px 6px rgba(15,23,42,0.06)',
                transform: plan.popular ? 'translateY(-8px)' : 'none',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}>
                {/* Top badge */}
                {plan.popular && !isCurrent && (
                  <div style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center', padding: '6px', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                    <IcoStar /> Most Popular
                  </div>
                )}
                {isCurrent && (
                  <div style={{ background: plan.color, color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center', padding: '6px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    ✓ Your current plan
                  </div>
                )}

                <div style={{ padding: '24px 22px' }}>
                  {/* Plan name + price */}
                  <div style={{ marginBottom: 20 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: plan.color, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{plan.label}</span>
                    <div style={{ margin: '8px 0 6px' }}>
                      {price === null ? (
                        <span style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>Custom</span>
                      ) : price === 0 ? (
                        <span style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>Free</span>
                      ) : (
                        <div>
                          <span style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>
                            ₹{annual ? Math.round(price / 12).toLocaleString('en-IN') : price.toLocaleString('en-IN')}
                          </span>
                          <span style={{ fontSize: 13, color: '#94a3b8', marginLeft: 4 }}>/month</span>
                          {annual && (
                            <p style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, margin: '4px 0 0' }}>
                              Billed ₹{price.toLocaleString('en-IN')}/year — save {annualSavingsPct}%
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.55 }}>{plan.desc}</p>
                  </div>

                  {/* CTA button */}
                  {payErr && paying === null && (
                    <div style={{ fontSize: 12, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: '8px 12px', marginBottom: 12 }}>{payErr}</div>
                  )}
                  <button
                    disabled={isCurrent || isLoading || (!isUpgrade && plan.key !== 'Enterprise')}
                    onClick={() => handleUpgrade(plan.key)}
                    style={{
                      width: '100%', padding: '12px', borderRadius: 12, border: 'none',
                      fontSize: 14, fontWeight: 700, cursor: (isCurrent || (!isUpgrade && plan.key !== 'Enterprise')) ? 'default' : 'pointer',
                      marginBottom: 20, transition: 'all 0.15s', fontFamily: 'inherit',
                      background: isCurrent
                        ? '#f1f5f9'
                        : plan.ctaStyle === 'pro'
                        ? 'linear-gradient(135deg,#7c3aed,#a855f7)'
                        : plan.ctaStyle === 'enterprise'
                        ? 'linear-gradient(135deg,#d97706,#f59e0b)'
                        : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                      color: isCurrent ? '#64748b' : '#fff',
                      boxShadow: isCurrent ? 'none'
                        : plan.ctaStyle === 'pro' ? '0 4px 16px rgba(124,58,237,0.35)'
                        : plan.ctaStyle === 'enterprise' ? '0 4px 16px rgba(217,119,6,0.3)'
                        : '0 4px 16px rgba(26,86,219,0.3)',
                      opacity: (!isUpgrade && !isCurrent && plan.key !== 'Enterprise') ? 0.5 : 1,
                    }}>
                    {isLoading
                      ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                          <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
                          Processing…
                        </span>
                      : isCurrent ? '✓ Active' : plan.cta}
                  </button>

                  {/* Features list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {plan.features.map(f => (
                      <div key={f.text} style={{ display: 'flex', alignItems: 'flex-start', gap: 9, opacity: f.included ? 1 : 0.5 }}>
                        <span style={{ flexShrink: 0, marginTop: 1 }}>
                          {f.included ? <IcoCheck color={plan.color} /> : <IcoLock />}
                        </span>
                        <span style={{ fontSize: 13, color: f.included ? '#374151' : '#94a3b8', lineHeight: 1.45 }}>{f.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Feature comparison table ─────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, overflow: 'hidden', marginBottom: 40 }}>
          <div style={{ padding: '18px 28px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Full feature comparison</h3>
          </div>

          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1fr 1fr', padding: '12px 28px', background: '#f8faff', borderBottom: '1px solid #e2e8f0', gap: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Feature</span>
            {['Free', 'Pro', 'Enterprise'].map(p => (
              <span key={p} style={{ fontSize: 13, fontWeight: 700, textAlign: 'center', color: currentPlan === p ? '#7c3aed' : '#374151' }}>
                {p} {currentPlan === p && '✓'}
              </span>
            ))}
          </div>

          {COMPARISON.map((row, i) => (
            <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr 1fr 1fr', padding: '12px 28px', gap: 8, borderBottom: i < COMPARISON.length - 1 ? '1px solid #f8faff' : 'none', background: i % 2 === 0 ? '#fff' : '#fafbfe', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>{row.label}</span>
              {row.vals.map((v, j) => (
                <div key={j} style={{ textAlign: 'center' }}>
                  {typeof v === 'boolean' ? (
                    v
                      ? <span style={{ display: 'inline-flex', justifyContent: 'center' }}><IcoCheck /></span>
                      : <span style={{ color: '#e2e8f0', fontSize: 18, lineHeight: 1 }}>—</span>
                  ) : (
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{v}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* ── FAQ ──────────────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 40 }}>
          {[
            { q: 'Can I upgrade at any time?', a: 'Yes. Upgrades take effect immediately. You will be charged the pro-rated amount for the remaining billing period.' },
            { q: 'What happens when I hit a limit?', a: 'You\'ll get a warning at 80% usage. At 100%, you\'ll be prompted to upgrade. Your existing data is always safe.' },
            { q: 'Is there a free trial for Pro?', a: 'The Free plan lets you test core features with real shipments. Contact us for extended access if you need more volume to evaluate.' },
            { q: 'Can I pay annually?', a: 'Yes — toggle to Annual billing above and save 20%. You\'ll be charged one lump sum for the full year.' },
            { q: 'Which payment methods are accepted?', a: 'UPI, credit/debit cards, net banking, and wallets — all via Razorpay. Accepts all major Indian payment methods including HDFC, SBI, ICICI, Kotak, and more.' },
            { q: 'Is my data safe if I downgrade?', a: 'Yes. All your shipments, farmers, and DDS records are preserved. You just won\'t be able to create new ones beyond the Free plan limits.' },
          ].map(f => (
            <div key={f.q} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 20px' }}>
              <p style={{ margin: '0 0 7px', fontSize: 13, fontWeight: 700, color: '#0f172a', lineHeight: 1.4 }}>{f.q}</p>
              <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{f.a}</p>
            </div>
          ))}
        </div>

        {/* ── Enterprise CTA strip ─────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(135deg,#0d1f4e,#162d75)', borderRadius: 18, padding: '32px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <p style={{ fontSize: 20, fontWeight: 800, color: '#fff', margin: '0 0 8px', letterSpacing: '-0.01em' }}>Large exporter or compliance team?</p>
            <p style={{ fontSize: 14, color: '#93c5fd', margin: 0, lineHeight: 1.6 }}>
              Get custom limits, dedicated support, SLA guarantees, and white-label options.<br />
              Pricing starts at ₹15,000/month for Enterprise.
            </p>
          </div>
          <button onClick={() => window.open('mailto:sales@naturexpress.in?subject=Enterprise+Plan+Enquiry', '_blank')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 28px', background: 'linear-gradient(135deg,#d97706,#f59e0b)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 20px rgba(217,119,6,0.4)', whiteSpace: 'nowrap' }}>
            Contact Enterprise Sales →
          </button>
        </div>
      </div>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
