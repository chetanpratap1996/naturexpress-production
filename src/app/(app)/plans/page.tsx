'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

declare global {
  interface Window {
    Razorpay: new (options: unknown) => { open: () => void };
  }
}

// ── Price constants (must match create-order/route.ts PLAN_PRICES) ───────────
const MONTHLY_PAISE = 499900;   // ₹4,999
const ANNUAL_PAISE  = 4799000;  // ₹47,990
const MONTHLY_INR   = 4999;
const ANNUAL_INR    = 47990;
const ANNUAL_PER_MO = 3999;

// ── Icons ─────────────────────────────────────────────────────────────────────
const IcoCheck = () => (
  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="3">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const IcoCross = () => (
  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="2.5">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const IcoStar = () => (
  <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);
const Spinner = () => (
  <div style={{ width: 16, height: 16, border: '2.5px solid rgba(255,255,255,0.35)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
);

const PRO_FEATURES = [
  { text: '200 shipments',                     included: true  },
  { text: '5,000 farmers',                     included: true  },
  { text: '2,000 satellite deforestation checks', included: true },
  { text: 'Unlimited DDS statements',          included: true  },
  { text: 'AI Compliance Advisor',             included: true  },
  { text: 'Certificate PDF export',            included: true  },
  { text: 'TRACES NT XML export',              included: true  },
  { text: 'Supplier portal with magic links',  included: true  },
  { text: 'Full dashboard & analytics',        included: true  },
  { text: 'Priority email support',            included: true  },
];

const FREE_FEATURES = [
  { text: '3 shipments',                       included: true  },
  { text: '50 farmers total',                  included: true  },
  { text: '10 satellite deforestation checks', included: true  },
  { text: '3 DDS statements',                  included: true  },
  { text: 'Farm map view',                     included: true  },
  { text: 'Basic dashboard',                   included: true  },
  { text: 'AI Compliance Advisor',             included: false },
  { text: 'Certificate PDF export',            included: false },
  { text: 'TRACES NT XML export',              included: false },
  { text: 'Supplier portal',                   included: false },
];

export default function PlansPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [annual,     setAnnual]     = useState(false);
  const [upgrading,  setUpgrading]  = useState(false);
  const [errMsg,     setErrMsg]     = useState('');

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const currentPlan = user?.plan ?? 'Free';
  const isAlreadyPro = currentPlan === 'Pro' || currentPlan === 'Enterprise';

  // ── Handle upgrade ──────────────────────────────────────────────────────────
  async function handleUpgrade() {
    if (!user?.id || upgrading) return;
    setUpgrading(true);
    setErrMsg('');

    try {
      // 1. Get fresh JWT access token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setErrMsg('Session expired. Please refresh the page and try again.');
        return;
      }
      const token = session.access_token;
      const billingPeriod = annual ? 'annual' : 'monthly';

      // 2. Create Razorpay order via API route
      const orderRes = await fetch('/api/payments/create-order', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({ plan: 'Pro', billing_period: billingPeriod }),
      });

      if (!orderRes.ok) {
        const e = await orderRes.json();
        throw new Error(e.error ?? 'Failed to create order');
      }

      const { razorpay_order_id, amount, currency, key_id, prefill } = await orderRes.json();

      // 3. Load Razorpay checkout script if not already loaded
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script    = document.createElement('script');
          script.src      = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload   = () => resolve();
          script.onerror  = () => reject(new Error('Failed to load Razorpay checkout. Check your internet connection.'));
          document.body.appendChild(script);
        });
      }

      // 4. Open Razorpay checkout
      const rzp = new window.Razorpay({
        key:         key_id,
        amount,
        currency,
        name:        'NatureXpress EUDR',
        description: `Pro Plan — ${billingPeriod === 'annual' ? 'Annual' : 'Monthly'}`,
        order_id:    razorpay_order_id,
        prefill,
        theme:       { color: '#1a56db' },
        modal: {
          ondismiss: () => setUpgrading(false),
        },
        handler: async (response: {
          razorpay_order_id:   string;
          razorpay_payment_id: string;
          razorpay_signature:  string;
        }) => {
          // 5. Verify payment signature server-side
          const verifyRes = await fetch('/api/payments/verify', {
            method:  'POST',
            headers: {
              'Content-Type':  'application/json',
              'Authorization': 'Bearer ' + token,
            },
            body: JSON.stringify({
              ...response,
              plan:           'Pro',
              billing_period: billingPeriod,
            }),
          });

          if (verifyRes.ok) {
            router.push('/dashboard?upgraded=true');
          } else {
            const e = await verifyRes.json();
            setErrMsg(e.error ?? 'Payment verification failed. Please contact support@naturexpress.in');
            setUpgrading(false);
          }
        },
      });

      rzp.open();
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : 'Payment failed. Please try again.');
      setUpgrading(false);
    }
  }

  // ── Loading / auth ──────────────────────────────────────────────────────────
  if (loading || !user) {
    return (
      <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
        <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
      </div>
    );
  }

  const priceDisplay = annual
    ? { main: `₹${ANNUAL_PER_MO.toLocaleString('en-IN')}`, sub: '/mo · billed annually', note: `₹${ANNUAL_INR.toLocaleString('en-IN')} total · save ₹${((MONTHLY_INR * 12) - ANNUAL_INR).toLocaleString('en-IN')}` }
    : { main: `₹${MONTHLY_INR.toLocaleString('en-IN')}`, sub: '/month',                   note: null };

  const amountDisplay = annual
    ? `₹${ANNUAL_INR.toLocaleString('en-IN')} billed today`
    : `₹${MONTHLY_INR.toLocaleString('en-IN')} billed today`;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter',system-ui,sans-serif" }}>
      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-pulse   { 0%,100%{opacity:1} 50%{opacity:0.5} }
        * { box-sizing: border-box; }
        .px-toggle { cursor: pointer; }
        .px-card-hover:hover { transform: translateY(-2px); box-shadow: 0 12px 48px rgba(15,23,42,0.13) !important; }
        .px-card-hover { transition: transform 0.18s, box-shadow 0.18s; }
      `}</style>

      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <button onClick={() => router.push('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#475569', cursor: 'pointer', fontFamily: 'inherit' }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          Dashboard
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: isAlreadyPro ? '#dcfce7' : '#fef3c7', color: isAlreadyPro ? '#15803d' : '#92400e' }}>
            Current plan: {currentPlan}
          </span>
        </div>
      </header>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: 'clamp(24px,4vw,48px) 24px' }}>

        {/* ── Hero text ─────────────────────────────────────────────────────── */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h1 style={{ fontSize: 'clamp(24px,4vw,36px)', fontWeight: 800, color: '#0f172a', margin: '0 0 12px', letterSpacing: '-0.03em' }}>
            Upgrade to Pro
          </h1>
          <p style={{ fontSize: 15, color: '#64748b', margin: '0 0 28px', lineHeight: 1.65 }}>
            Full EUDR compliance workflow — AI advisor, satellite checks, DDS certificates, supplier portal.
          </p>

          {/* Billing toggle */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 100, padding: '6px 6px 6px 18px', boxShadow: '0 1px 4px rgba(15,23,42,0.06)' }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#94a3b8' : '#0f172a' }}>Monthly</span>
            <div
              className="px-toggle"
              onClick={() => setAnnual(a => !a)}
              style={{ width: 44, height: 24, borderRadius: 12, background: annual ? '#1a56db' : '#e2e8f0', position: 'relative', transition: 'background 0.2s' }}
            >
              <div style={{ position: 'absolute', top: 3, left: annual ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }} />
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#0f172a' : '#94a3b8' }}>Annual</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', background: '#4ade80', borderRadius: 100, padding: '3px 10px' }}>Save 20%</span>
          </div>
        </div>

        {/* ── Error banner ──────────────────────────────────────────────────── */}
        {errMsg && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', marginBottom: 24, fontSize: 13, color: '#b91c1c', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {errMsg}
          </div>
        )}

        {/* ── Plan cards ────────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 24, alignItems: 'start', marginBottom: 40 }}>

          {/* Free card */}
          <div className="px-card-hover" style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 20, padding: '28px 24px', boxShadow: '0 2px 12px rgba(15,23,42,0.06)' }}>
            <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#64748b', margin: '0 0 6px' }}>Free</p>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Current plan</h2>
            <div style={{ margin: '16px 0 24px' }}>
              <span style={{ fontSize: 36, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>₹0</span>
              <span style={{ fontSize: 13, color: '#94a3b8', marginLeft: 4 }}>forever free</span>
            </div>
            <div style={{ display: 'block', width: '100%', padding: '12px 0', borderRadius: 10, fontSize: 13, fontWeight: 700, textAlign: 'center', background: '#f1f5f9', color: '#64748b', marginBottom: 24, cursor: 'default' }}>
              Your current plan
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {FREE_FEATURES.map(f => (
                <div key={f.text} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: f.included ? '#dcfce7' : 'transparent', border: f.included ? '1px solid #bbf7d0' : 'none' }}>
                    {f.included ? <IcoCheck /> : <IcoCross />}
                  </div>
                  <span style={{ fontSize: 13, color: f.included ? '#374151' : '#94a3b8' }}>{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pro card */}
          <div className="px-card-hover" style={{ background: 'linear-gradient(155deg,#1a3fa3,#1e56db,#2563eb)', border: '2px solid #3b82f6', borderRadius: 20, padding: '28px 24px', boxShadow: '0 8px 40px rgba(26,86,219,0.3)', position: 'relative' }}>
            {/* Most popular badge */}
            <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: '#f59e0b', color: '#78350f', fontSize: 11, fontWeight: 800, padding: '4px 14px', borderRadius: 100, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 5 }}>
              <IcoStar /> Most popular
            </div>

            <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#93c5fd', margin: '0 0 6px' }}>Pro</p>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Full compliance workflow</h2>
            <div style={{ margin: '16px 0 4px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 36, fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>{priceDisplay.main}</span>
                <span style={{ fontSize: 13, color: '#bfdbfe' }}>{priceDisplay.sub}</span>
              </div>
              {priceDisplay.note && (
                <p style={{ fontSize: 12, color: '#86efac', fontWeight: 600, margin: '4px 0 0' }}>{priceDisplay.note}</p>
              )}
            </div>

            {isAlreadyPro ? (
              <div style={{ display: 'block', width: '100%', padding: '13px 0', borderRadius: 10, fontSize: 13, fontWeight: 700, textAlign: 'center', background: 'rgba(255,255,255,0.2)', color: '#fff', marginTop: 20, marginBottom: 24, cursor: 'default' }}>
                ✓ You are on Pro
              </div>
            ) : (
              <button
                onClick={handleUpgrade}
                disabled={upgrading}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '13px 0', borderRadius: 10, fontSize: 14, fontWeight: 700, background: upgrading ? 'rgba(255,255,255,0.5)' : '#fff', color: upgrading ? '#94a3b8' : '#1a56db', border: 'none', cursor: upgrading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(255,255,255,0.2)', marginTop: 20, marginBottom: 8, transition: 'all 0.15s' }}
              >
                {upgrading ? <><Spinner /> Processing…</> : `Upgrade to Pro — ${amountDisplay}`}
              </button>
            )}

            {!isAlreadyPro && (
              <p style={{ fontSize: 11, color: '#bfdbfe', textAlign: 'center', margin: '0 0 20px' }}>
                UPI · Cards · Net Banking · Wallets via Razorpay
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {PRO_FEATURES.map(f => (
                <div key={f.text} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(74,222,128,0.2)', border: '1px solid rgba(74,222,128,0.3)' }}>
                    <IcoCheck />
                  </div>
                  <span style={{ fontSize: 13, color: '#e0f2fe' }}>{f.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Enterprise card */}
          <div className="px-card-hover" style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 20, padding: '28px 24px', boxShadow: '0 2px 12px rgba(15,23,42,0.06)' }}>
            <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#d97706', margin: '0 0 6px' }}>Enterprise</p>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>Built for large operations</h2>
            <div style={{ margin: '16px 0 24px' }}>
              <span style={{ fontSize: 36, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>Custom</span>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>Talk to us for a tailored quote</p>
            </div>
            <a href="/contact"
              style={{ display: 'block', width: '100%', padding: '12px 0', borderRadius: 10, fontSize: 14, fontWeight: 700, textAlign: 'center', background: '#0f172a', color: '#fff', textDecoration: 'none', marginBottom: 24 }}>
              Contact sales →
            </a>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {[
                'Unlimited shipments & farmers',
                'Unlimited satellite checks',
                'All Pro features',
                'Custom integrations & API access',
                'Dedicated account manager',
                'SLA guarantee',
                'White-label PDF option',
                'Priority phone & WhatsApp support',
                'Onboarding & training',
              ].map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#dcfce7', border: '1px solid #bbf7d0' }}>
                    <IcoCheck />
                  </div>
                  <span style={{ fontSize: 13, color: '#374151' }}>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Trust strip ───────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', padding: '20px 24px', background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', marginBottom: 32 }}>
          {['🔒 AES-256 encrypted', '🇮🇳 GST invoice on request', '🇪🇺 EU Reg. 2023/1115 compliant', '💳 UPI · Cards · Net Banking', '🔄 Cancel anytime'].map(item => (
            <span key={item} style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>{item}</span>
          ))}
        </div>

        {/* ── FAQ ───────────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: '24px 28px' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 16px' }}>Common questions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { q: 'Does my data carry over when I upgrade?', a: 'Yes — all your farmers, shipments, and DDS data stay. Upgrading just unlocks higher limits and Pro features.' },
              { q: 'Can I cancel after upgrading?', a: 'Yes. Contact us at support@naturexpress.in and we will process a refund per our refund policy. See /refund for details.' },
              { q: 'What payment methods work?', a: 'UPI, credit/debit cards, net banking, and wallets — all via Razorpay. GST invoice available on request.' },
              { q: 'Is annual billing cheaper?', a: `Yes — ₹${ANNUAL_INR.toLocaleString('en-IN')} total (₹${ANNUAL_PER_MO}/mo effective) vs ₹${MONTHLY_INR}/mo monthly. Saves ₹${((MONTHLY_INR * 12) - ANNUAL_INR).toLocaleString('en-IN')} over 12 months.` },
            ].map(({ q, a }) => (
              <div key={q}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: '0 0 4px' }}>{q}</p>
                <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.6 }}>{a}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
