'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Check, Star, CaretLeft, WarningCircle, ShieldCheck, ArrowRight } from '@phosphor-icons/react';

declare global {
  interface Window {
    Razorpay: new (options: unknown) => { open: () => void };
  }
}

const GROWTH_FEATURES = [
  'Up to 500 unique verified farms',
  '1,000 Sentinel-2 satellite checks / quarter',
  '15 shipment evidence packs / quarter',
  '1-Click GPS Polygon Fixer & Offline Field App',
  'Supplier Portal & WhatsApp collection links',
  '3 team seats',
];

const PRO_FEATURES = [
  'Up to 2,500 unique verified farms',
  '5,000 Sentinel-2 satellite checks / year',
  '60 shipment evidence packs / year',
  'EU-Buyer Ready GeoJSON & DDS Evidence Pack',
  'Two-Lane Aggregator Silo Segregation',
  'Shareable EU Buyer Verification Passport',
  '5-Year Article 12 Audit Document Vault',
  '5 team seats & priority onboarding support',
];

const ENTERPRISE_FEATURES = [
  '10,000+ unique verified farms (contracted bands)',
  '25,000+ Sentinel-2 satellite checks / year',
  'Custom ERP / API integrations & webhooks',
  'White-label EU Buyer Verification Passport',
  'Dedicated compliance manager & field training',
  'Technical Accuracy SLA & priority WhatsApp desk',
];

export default function PlansPage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useApp();
  const [upgradingPlan, setUpgradingPlan] = useState<'Growth' | 'Pro' | null>(null);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const currentPlan = (user?.plan ?? 'Free') as string;
  const isPro = currentPlan === 'Pro' || currentPlan === 'Enterprise';
  const isGrowth = currentPlan === 'Growth' || currentPlan === 'Basic';

  async function handleCheckout(plan: 'Growth' | 'Pro', billingPeriod: 'quarterly' | 'annual') {
    if (!user?.id || upgradingPlan) return;
    setUpgradingPlan(plan);
    setErrMsg('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setErrMsg('Session expired. Please refresh the page and try again.');
        setUpgradingPlan(null);
        return;
      }
      const token = session.access_token;

      const orderRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({ plan, billing_period: billingPeriod }),
      });

      if (!orderRes.ok) {
        const e = await orderRes.json();
        throw new Error(e.error ?? 'Failed to create order');
      }

      const { razorpay_order_id, amount, currency, key_id, prefill } = await orderRes.json();

      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Failed to load Razorpay checkout. Check your internet connection.'));
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay({
        key: key_id,
        amount,
        currency,
        name: 'NatureXpress EUDR',
        description: `${plan} Plan — ${billingPeriod === 'annual' ? 'Annual' : 'Quarterly'}`,
        order_id: razorpay_order_id,
        prefill,
        theme: { color: '#0f4c3a' },
        modal: {
          ondismiss: () => setUpgradingPlan(null),
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + token,
            },
            body: JSON.stringify({
              ...response,
              plan,
              billing_period: billingPeriod,
            }),
          });

          if (verifyRes.ok) {
            await refreshUser();
            router.push('/dashboard?upgraded=true');
          } else {
            const e = await verifyRes.json();
            setErrMsg(e.error ?? 'Payment verification failed. Please contact support@naturexpress.in');
            setUpgradingPlan(null);
          }
        },
      });

      rzp.open();
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : 'Payment failed. Please try again.');
      setUpgradingPlan(null);
    }
  }

  if (loading || !user) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f7f7f4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #cce0d6', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
        <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif", paddingBottom: 60 }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #e5e4de', padding: '10px 16px', minHeight: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <button
          onClick={() => router.push('/dashboard')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', color: '#475569', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
        >
          <CaretLeft size={15} weight="bold" /> Back to Dashboard
        </button>
        <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 99, background: '#eaf2ee', color: '#0f4c3a' }}>
          Current Plan: {currentPlan}
        </span>
      </header>

      <div id="nx-plans-pad" style={{ maxWidth: 1120, margin: '0 auto', padding: 'clamp(20px, 4vw, 36px) clamp(14px, 3vw, 24px) 0' }}>
        <div style={{ textAlign: 'center', maxWidth: 680, margin: '0 auto 24px' }}>
          <p style={{ fontSize: 11, fontWeight: 800, color: '#0f4c3a', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 8px' }}>
            Upgrade Your Workspace
          </p>
          <h1 style={{ fontSize: 'clamp(24px,4vw,36px)', fontWeight: 800, color: '#0d1411', margin: '0 0 10px', letterSpacing: '-0.02em' }}>
            Self-serve plans or done-for-you Dec 31 Readiness.
          </h1>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0, lineHeight: 1.6 }}>
            Verify your farm network once and reuse verified plots across every EU export batch. GST invoice issued on all payments via Razorpay.
          </p>
        </div>

        {/* Rapid Readiness Sprint Highlight Banner */}
        <div style={{ background: '#0d1411', color: '#fff', borderRadius: 18, padding: '20px 24px', marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, border: '1px solid #0f4c3a' }}>
          <div>
            <span style={{ display: 'inline-block', fontSize: 10, fontWeight: 800, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
              Done-For-You Onboarding
            </span>
            <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 800 }}>
              Rapid Readiness Sprint (₹1.0L – ₹2.5L) &amp; Managed White-Label
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1' }}>
              Done-for-you CSV cleanup, satellite verification, EU Buyer Handoff Passport &amp; own-brand setup.
            </p>
          </div>
          <button
            onClick={() => router.push('/contact?plan=readiness-sprint')}
            style={{ padding: '11px 18px', borderRadius: 12, border: 'none', background: '#0f4c3a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
          >
            Book Sprint / White-Label →
          </button>
        </div>

        {errMsg && (
          <div style={{ maxWidth: 720, margin: '0 auto 24px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#b91c1c' }}>
            <WarningCircle size={18} weight="duotone" />
            <span>{errMsg}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(290px, 100%), 1fr))', gap: 20, alignItems: 'stretch' }}>
          {/* Growth Quarterly */}
          <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', margin: '0 0 8px' }}>Growth</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
              <span style={{ fontSize: 34, fontWeight: 800, color: '#0d1411', fontVariantNumeric: 'tabular-nums' }}>₹24,999</span>
              <span style={{ fontSize: 13, color: '#64748b' }}>/quarter</span>
            </div>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#0f4c3a', margin: '0 0 12px' }}>~₹8,333/month · Billed quarterly</p>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>Built for seasonal exporters &amp; curing works.</p>

            <button
              disabled={upgradingPlan !== null || isGrowth || isPro}
              onClick={() => handleCheckout('Growth', 'quarterly')}
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e5e4de',
                background: isGrowth || isPro ? '#f1f5f9' : '#f7f7f4', color: isGrowth || isPro ? '#94a3b8' : '#0d1411',
                fontSize: 13, fontWeight: 700, cursor: (upgradingPlan !== null || isGrowth || isPro) ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', marginBottom: 22,
              }}
            >
              {upgradingPlan === 'Growth' ? 'Opening Razorpay…' : isGrowth ? 'Current Plan' : isPro ? 'Included in Pro' : 'Start Growth — ₹24,999/qtr'}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              {GROWTH_FEATURES.map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#374151' }}>
                  <Check size={15} weight="bold" color="#0f4c3a" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pro Annual */}
          <div style={{ background: '#0d1411', color: '#fff', border: '2px solid #0f4c3a', borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column', position: 'relative', boxShadow: '0 16px 40px rgba(13,20,17,0.18)' }}>
            <div style={{ position: 'absolute', top: -12, left: 24, background: '#0f4c3a', color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 12px', borderRadius: 99, textTransform: 'uppercase', letterSpacing: '0.07em', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={12} weight="fill" /> Recommended · Best Value
            </div>
            <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#34d399', margin: '0 0 8px' }}>Pro Annual</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
              <span style={{ fontSize: 34, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>₹89,000</span>
              <span style={{ fontSize: 13, color: '#94a3b8' }}>/year</span>
            </div>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#34d399', margin: '0 0 12px' }}>~₹7,417/month · Save ₹10,996 vs quarterly</p>
            <p style={{ fontSize: 13, color: '#cbd5e1', margin: '0 0 20px' }}>Full traceability &amp; EU buyer handoff for active exporters.</p>

            <button
              disabled={upgradingPlan !== null || isPro}
              onClick={() => handleCheckout('Pro', 'annual')}
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 12, border: 'none',
                background: isPro ? '#1e293b' : '#0f4c3a', color: isPro ? '#94a3b8' : '#fff',
                fontSize: 13, fontWeight: 700, cursor: (upgradingPlan !== null || isPro) ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', marginBottom: 22,
              }}
            >
              {upgradingPlan === 'Pro' ? 'Opening Razorpay…' : isPro ? 'Current Plan' : 'Start Pro — ₹89,000/yr'}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              {PRO_FEATURES.map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#e2e8f0' }}>
                  <Check size={15} weight="bold" color="#34d399" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Enterprise */}
          <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#64748b', margin: '0 0 8px' }}>Enterprise</p>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 }}>
              <span style={{ fontSize: 32, fontWeight: 800, color: '#0d1411', fontVariantNumeric: 'tabular-nums' }}>From ₹2,50,000</span>
              <span style={{ fontSize: 13, color: '#64748b' }}>/year</span>
            </div>
            <p style={{ fontSize: 12, fontWeight: 600, color: '#0f4c3a', margin: '0 0 12px' }}>Custom contracted bands · Dedicated SLA</p>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>For large trading houses &amp; multi-origin groups.</p>

            <button
              onClick={() => router.push('/contact')}
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid #e5e4de',
                background: '#f7f7f4', color: '#0d1411', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                fontFamily: 'inherit', marginBottom: 22,
              }}
            >
              Contact Sales →
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              {ENTERPRISE_FEATURES.map((f) => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#374151' }}>
                  <Check size={15} weight="bold" color="#0f4c3a" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 28, background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: '16px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={20} weight="duotone" color="#0f4c3a" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
              Still testing? Try our complimentary 5-plot Pre-Purchase Satellite Check first.
            </span>
          </div>
          <button
            onClick={() => router.push('/pre-purchase')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, border: '1px solid #e5e4de', background: '#fafaf8', color: '#0f4c3a', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Open Pre-Purchase Check <ArrowRight size={13} weight="bold" />
          </button>
        </div>
      </div>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
