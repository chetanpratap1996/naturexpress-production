'use client';

import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';

const PLANS = [
  {
    key: 'Free',
    price: 0,
    label: 'Free',
    desc: 'Try NatureXpress with a small shipment',
    color: '#64748b',
    bg: '#f8fafc',
    border: '#e2e8f0',
    features: [
      '3 shipments',
      '50 farmers total',
      '10 satellite checks',
      '3 DDS statements',
      'Basic compliance dashboard',
      'Farm map view',
    ],
    locked: [
      'Bulk CSV import',
      'AI compliance advisor',
      'Compliance certificate',
      'Supplier portal',
    ],
    cta: 'Current plan',
    ctaDisabled: true,
  },
  {
    key: 'Basic',
    price: 1999,
    label: 'Basic',
    desc: 'For small exporters with regular EU shipments',
    color: '#1a56db',
    bg: '#eff6ff',
    border: '#bfdbfe',
    features: [
      '20 shipments',
      '500 farmers total',
      '200 satellite checks',
      '20 DDS statements',
      'Bulk CSV import',
      'Compliance certificate PDF',
      'Supplier portal',
      'Farm map view',
    ],
    locked: ['AI compliance advisor'],
    cta: 'Upgrade to Basic',
    ctaDisabled: false,
  },
  {
    key: 'Pro',
    price: 4999,
    label: 'Pro',
    popular: true,
    desc: 'For growing exporters with multiple shipments',
    color: '#7c3aed',
    bg: '#faf5ff',
    border: '#ddd6fe',
    features: [
      '200 shipments',
      '5,000 farmers total',
      '2,000 satellite checks',
      '200 DDS statements',
      'Bulk CSV import',
      'AI compliance advisor (Claude)',
      'Compliance certificate PDF',
      'Supplier portal',
      'Farm map + realtime tracking',
      'Priority email support',
    ],
    locked: [],
    cta: 'Upgrade to Pro',
    ctaDisabled: false,
  },
  {
    key: 'Enterprise',
    price: null,
    label: 'Enterprise',
    desc: 'For large exporters and compliance teams',
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
    features: [
      'Unlimited shipments',
      'Unlimited farmers',
      'Unlimited satellite checks',
      'Unlimited DDS statements',
      'Everything in Pro',
      'Custom integrations',
      'Dedicated account manager',
      'SLA guarantee',
      'Audit-ready compliance reports',
    ],
    locked: [],
    cta: 'Contact sales',
    ctaDisabled: false,
  },
];

const CHECK = () => (
  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const LOCK = () => (
  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

export default function UpgradePage() {
  const router = useRouter();
  const { user } = useApp();

  if (!user) return null;

  const currentPlan = user.plan ?? 'Free';

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* Topbar */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>Plans & Pricing</h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>Current plan: <strong style={{ color: '#1a56db' }}>{currentPlan}</strong></p>
        </div>
        <button onClick={() => router.push('/dashboard')}
          style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '8px 16px', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
          ← Back to dashboard
        </button>
      </header>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>

        {/* Hero */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 10px' }}>
            EUDR Compliance Platform
          </p>
          <h2 style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '0 0 10px', letterSpacing: '-0.02em' }}>
            Simple, transparent pricing
          </h2>
          <p style={{ fontSize: 15, color: '#64748b', margin: 0, maxWidth: 500, marginLeft: 'auto', marginRight: 'auto' }}>
            Start free. Upgrade when you need more shipments, farmers, or the AI advisor.
          </p>
        </div>

        {/* Plan cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, alignItems: 'start' }}>
          {PLANS.map(plan => {
            const isCurrent = currentPlan === plan.key;
            return (
              <div key={plan.key} style={{
                background: '#fff',
                border: `2px solid ${isCurrent ? plan.color : plan.border}`,
                borderRadius: 16,
                overflow: 'hidden',
                position: 'relative',
                boxShadow: plan.popular ? '0 8px 32px rgba(124,58,237,0.15)' : '0 1px 4px rgba(15,23,42,0.06)',
                transform: plan.popular ? 'scale(1.02)' : 'none',
              }}>
                {/* Popular badge */}
                {plan.popular && (
                  <div style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', fontSize: 10, fontWeight: 700, textAlign: 'center', padding: '5px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Most Popular
                  </div>
                )}

                {/* Current badge */}
                {isCurrent && (
                  <div style={{ background: plan.color, color: '#fff', fontSize: 10, fontWeight: 700, textAlign: 'center', padding: '5px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    Your current plan
                  </div>
                )}

                <div style={{ padding: '20px' }}>
                  {/* Plan header */}
                  <div style={{ marginBottom: 16 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: plan.color, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{plan.label}</span>
                    <div style={{ marginTop: 6, marginBottom: 6 }}>
                      {plan.price === null ? (
                        <span style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>Custom</span>
                      ) : plan.price === 0 ? (
                        <span style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>Free</span>
                      ) : (
                        <div>
                          <span style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>₹{plan.price.toLocaleString('en-IN')}</span>
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>/month</span>
                        </div>
                      )}
                    </div>
                    <p style={{ fontSize: 12, color: '#64748b', margin: 0, lineHeight: 1.5 }}>{plan.desc}</p>
                  </div>

                  {/* CTA */}
                  <button
                    disabled={plan.ctaDisabled || isCurrent}
                    onClick={() => {
                      if (plan.key === 'Enterprise') {
                        window.open('mailto:sales@naturexpress.in', '_blank');
                      } else if (!plan.ctaDisabled && !isCurrent) {
                        // In real app: trigger payment flow
                        router.push('/dashboard');
                      }
                    }}
                    style={{
                      width: '100%', padding: '10px', borderRadius: 10, border: 'none',
                      fontSize: 13, fontWeight: 700, cursor: (plan.ctaDisabled || isCurrent) ? 'default' : 'pointer',
                      marginBottom: 18, transition: 'all 0.15s',
                      background: isCurrent
                        ? '#f1f5f9'
                        : plan.popular
                        ? 'linear-gradient(135deg,#7c3aed,#a855f7)'
                        : plan.key === 'Enterprise'
                        ? 'linear-gradient(135deg,#d97706,#f59e0b)'
                        : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                      color: isCurrent ? '#64748b' : '#fff',
                      boxShadow: isCurrent ? 'none' : plan.popular ? '0 2px 10px rgba(124,58,237,0.3)' : '0 2px 8px rgba(26,86,219,0.2)',
                    }}>
                    {isCurrent ? '✓ Active' : plan.cta}
                  </button>

                  {/* Features */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {plan.features.map(f => (
                      <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                        <span style={{ flexShrink: 0, marginTop: 1 }}><CHECK /></span>
                        <span style={{ fontSize: 12, color: '#374151', lineHeight: 1.4 }}>{f}</span>
                      </div>
                    ))}
                    {plan.locked.map(f => (
                      <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                        <span style={{ flexShrink: 0, marginTop: 1 }}><LOCK /></span>
                        <span style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.4 }}>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature comparison table */}
        <div style={{ marginTop: 48, background: '#fff', border: '1px solid #e4eaf4', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <div style={{ padding: '18px 24px', borderBottom: '1px solid #f0f4ff' }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Full feature comparison</h3>
          </div>

          {/* Header row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '12px 24px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Feature</span>
            {['Free', 'Basic', 'Pro', 'Enterprise'].map(p => (
              <span key={p} style={{ fontSize: 12, fontWeight: 700, color: currentPlan === p ? '#1a56db' : '#374151', textAlign: 'center' }}>
                {p} {currentPlan === p && '✓'}
              </span>
            ))}
          </div>

          {[
            { label: 'Shipments',         vals: ['3', '20', '200', 'Unlimited'] },
            { label: 'Farmers',           vals: ['50', '500', '5,000', 'Unlimited'] },
            { label: 'Satellite checks',  vals: ['10', '200', '2,000', 'Unlimited'] },
            { label: 'DDS statements',    vals: ['3', '20', '200', 'Unlimited'] },
            { label: 'Bulk CSV import',   vals: [false, true, true, true] },
            { label: 'AI advisor',        vals: [false, false, true, true] },
            { label: 'Certificate PDF',   vals: [false, true, true, true] },
            { label: 'Supplier portal',   vals: [false, true, true, true] },
            { label: 'Farm map',          vals: [true, true, true, true] },
            { label: 'Priority support',  vals: [false, false, false, true] },
          ].map((row, i) => (
            <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', padding: '11px 24px', gap: 8, borderBottom: '1px solid #f8fafc', background: i % 2 === 0 ? '#fff' : '#fafbfd', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#374151', fontWeight: 500 }}>{row.label}</span>
              {row.vals.map((v, j) => (
                <div key={j} style={{ textAlign: 'center' }}>
                  {typeof v === 'boolean' ? (
                    v
                      ? <span style={{ color: '#22c55e', fontSize: 16 }}>✓</span>
                      : <span style={{ color: '#e2e8f0', fontSize: 16 }}>—</span>
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{v}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* FAQ strip */}
        <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
          {[
            { q: 'Can I upgrade at any time?', a: 'Yes, upgrades take effect immediately. You\'ll be charged the pro-rated difference.' },
            { q: 'What happens when I hit the limit?', a: 'You\'ll see a warning at 80% usage. At 100%, you\'ll be prompted to upgrade before adding more.' },
            { q: 'Is there a free trial for Pro?', a: 'Your Free plan lets you test all core features. Contact us for a Pro trial if you need more volume.' },
          ].map(f => (
            <div key={f.q} style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
              <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{f.q}</p>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>{f.a}</p>
            </div>
          ))}
        </div>

      </div>

      <style>{`* { box-sizing: border-box; }`}</style>
    </div>
  );
}
