'use client';

import { useState } from 'react';

const ANNUAL_MONTHLY = 3999;   // ₹47,990 ÷ 12, rounded
const ANNUAL_TOTAL   = 47990;
const MONTHLY        = 4999;

const plans = [
  {
    key: 'free',
    name: 'Free',
    tagline: 'Try before you commit',
    price: { monthly: 0, annual: 0 },
    cta: 'Start free — no card needed',
    href: '/signup',
    highlighted: false,
    badge: null,
    features: [
      { text: '3 shipments', included: true },
      { text: '50 farmers total', included: true },
      { text: '10 satellite deforestation checks', included: true },
      { text: '3 DDS statements', included: true },
      { text: 'Farm map view', included: true },
      { text: 'Basic dashboard', included: true },
      { text: 'AI Compliance Advisor', included: false },
      { text: 'Certificate PDF export', included: false },
      { text: 'TRACES NT XML export', included: false },
      { text: 'Supplier portal', included: false },
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    tagline: 'Full compliance workflow',
    price: { monthly: MONTHLY, annual: ANNUAL_MONTHLY },
    cta: 'Start with Pro',
    href: '/signup?plan=pro',
    highlighted: true,
    badge: 'Most popular',
    features: [
      { text: '200 shipments', included: true },
      { text: '5,000 farmers', included: true },
      { text: '2,000 satellite deforestation checks', included: true },
      { text: 'Unlimited DDS statements', included: true },
      { text: 'Farm map view', included: true },
      { text: 'Full dashboard & analytics', included: true },
      { text: 'AI Compliance Advisor', included: true },
      { text: 'Certificate PDF export', included: true },
      { text: 'TRACES NT XML export', included: true },
      { text: 'Supplier portal with magic links', included: true },
    ],
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'Built around your operation',
    price: null,
    cta: 'Contact sales',
    href: '/contact',
    highlighted: false,
    badge: null,
    features: [
      { text: 'Unlimited shipments & farmers', included: true },
      { text: 'Unlimited satellite checks', included: true },
      { text: 'Unlimited DDS statements', included: true },
      { text: 'All Pro features', included: true },
      { text: 'Custom integrations', included: true },
      { text: 'Dedicated account manager', included: true },
      { text: 'SLA guarantee', included: true },
      { text: 'White-label PDF option', included: true },
      { text: 'Onboarding & training', included: true },
      { text: 'Priority phone & WhatsApp support', included: true },
    ],
  },
];

const faqs = [
  {
    q: 'What is a "shipment" in NatureXpress?',
    a: 'A shipment represents one export consignment — e.g. one container of green coffee to an EU buyer. Each shipment has its own DDS statement, satellite-verified farmer pool, and compliance certificate.',
  },
  {
    q: 'What satellite data do you use for deforestation checks?',
    a: 'We use ESA Copernicus Sentinel-2 imagery to verify that each farm polygon was forested (not cleared) as of 31 December 2020 — the EUDR baseline date. Results are embedded in your DDS and compliance certificate.',
  },
  {
    q: 'Can I upgrade from Free to Pro later?',
    a: 'Yes. Your farmers, shipments, and DDS data carry over when you upgrade. You will not lose any work done on the Free plan.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI, credit/debit cards, net banking, and wallets via Razorpay. GST invoice is issued for every payment.',
  },
  {
    q: 'Is the annual plan truly cheaper?',
    a: `Yes — the annual Pro plan costs ₹${ANNUAL_TOTAL.toLocaleString('en-IN')} (₹${ANNUAL_MONTHLY}/mo effective), compared to ₹${MONTHLY}/mo billed monthly. That saves ₹${((MONTHLY * 12) - ANNUAL_TOTAL).toLocaleString('en-IN')} over 12 months.`,
  },
  {
    q: 'Do you offer a plan for large trading houses?',
    a: 'Yes — contact us for Enterprise pricing. We support white-labelling, bulk farmer uploads via CSV/API, and custom integrations with existing ERP or supply-chain systems.',
  },
];

export default function PricingClient() {
  const [annual, setAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div style={{ fontFamily: "'Inter',system-ui,sans-serif", background: '#f0f4ff', minHeight: '100vh' }}>

      {/* ── Escape sidebar layout ─────────────────────────────── */}
      <style>{`
        @media (max-width: 1023px) { #px-pricing-wrap { margin-top: -56px !important; width: 100vw !important; } }
        @media (min-width: 1024px) { #px-pricing-wrap { margin-left: -220px !important; width: calc(100% + 220px) !important; } }
        * { box-sizing: border-box; }
        .px-card:hover { transform: translateY(-3px); box-shadow: 0 12px 48px rgba(15,23,42,0.12) !important; }
        .px-card { transition: transform 0.18s, box-shadow 0.18s; }
        .px-btn:hover { filter: brightness(1.07); transform: translateY(-1px); }
        .px-btn { transition: filter 0.15s, transform 0.15s; }
        .px-toggle { cursor: pointer; transition: background 0.2s; }
        .px-faq-btn:hover { background: #f8fafc; }
      `}</style>

      <div id="px-pricing-wrap" style={{ width: '100%' }}>

        {/* ── Hero ────────────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#1e3fa3 60%,#2563eb 100%)', padding: 'clamp(56px,8vw,96px) 24px clamp(40px,6vw,72px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 1.5px,transparent 1.5px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 680, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 100, padding: '7px 16px', marginBottom: 20 }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', animation: 'nx-pulse 2s ease infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.07em', textTransform: 'uppercase' }}>EUDR enforcement is active</span>
            </div>
            <h1 style={{ fontSize: 'clamp(28px,5vw,48px)', fontWeight: 800, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
              Simple, transparent pricing
            </h1>
            <p style={{ fontSize: 'clamp(15px,2vw,18px)', color: '#bfdbfe', margin: '0 0 36px', lineHeight: 1.65 }}>
              Start free. Upgrade when you need more shipments, farmers, or the full compliance workflow.
            </p>

            {/* Billing toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 100, padding: '6px 6px 6px 18px' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#93c5fd' : '#fff' }}>Monthly</span>
              <div
                className="px-toggle"
                onClick={() => setAnnual(a => !a)}
                style={{ width: 44, height: 24, borderRadius: 12, background: annual ? '#22c55e' : 'rgba(255,255,255,0.25)', position: 'relative' }}
              >
                <div style={{ position: 'absolute', top: 3, left: annual ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s' }} />
              </div>
              <span style={{ fontSize: 13, fontWeight: 600, color: annual ? '#fff' : '#93c5fd' }}>Annual</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', background: '#4ade80', borderRadius: 100, padding: '3px 10px' }}>Save 20%</span>
            </div>
          </div>
        </div>

        {/* ── Plan cards ─────────────────────────────────────────── */}
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: 'clamp(32px,5vw,56px) 24px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 24, alignItems: 'start' }}>
            {plans.map(plan => {
              const isHighlighted = plan.highlighted;
              const priceDisplay = plan.price === null
                ? null
                : plan.price.monthly === 0
                  ? { main: '₹0', sub: 'forever free' }
                  : annual
                    ? { main: `₹${plan.price.annual.toLocaleString('en-IN')}`, sub: '/mo · billed annually' }
                    : { main: `₹${plan.price.monthly.toLocaleString('en-IN')}`, sub: '/month' };

              return (
                <div
                  key={plan.key}
                  className="px-card"
                  style={{
                    background: isHighlighted ? 'linear-gradient(155deg,#1a3fa3,#1e56db,#2563eb)' : '#fff',
                    border: isHighlighted ? '2px solid #3b82f6' : '1.5px solid #e2e8f0',
                    borderRadius: 20,
                    padding: '32px 28px',
                    boxShadow: isHighlighted ? '0 8px 40px rgba(26,86,219,0.3)' : '0 2px 16px rgba(15,23,42,0.06)',
                    position: 'relative',
                    marginTop: isHighlighted ? 0 : 0,
                  }}
                >
                  {/* Badge */}
                  {plan.badge && (
                    <div style={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', background: '#f59e0b', color: '#78350f', fontSize: 11, fontWeight: 800, padding: '4px 14px', borderRadius: 100, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                      {plan.badge}
                    </div>
                  )}

                  {/* Plan name + tagline */}
                  <div style={{ marginBottom: 20 }}>
                    <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: isHighlighted ? '#93c5fd' : '#1a56db', margin: '0 0 6px' }}>{plan.name}</p>
                    <h2 style={{ fontSize: 20, fontWeight: 800, color: isHighlighted ? '#fff' : '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>{plan.tagline}</h2>
                  </div>

                  {/* Price */}
                  <div style={{ marginBottom: 28, minHeight: 64, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                    {priceDisplay ? (
                      <>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                          <span style={{ fontSize: 40, fontWeight: 800, color: isHighlighted ? '#fff' : '#0f172a', letterSpacing: '-0.03em', lineHeight: 1 }}>
                            {priceDisplay.main}
                          </span>
                        </div>
                        <span style={{ fontSize: 13, color: isHighlighted ? '#bfdbfe' : '#64748b', marginTop: 4 }}>
                          {priceDisplay.sub}
                          {plan.price?.monthly !== 0 && annual && (
                            <span style={{ display: 'block', fontSize: 12, color: isHighlighted ? '#86efac' : '#16a34a', fontWeight: 600, marginTop: 2 }}>
                              ₹{ANNUAL_TOTAL.toLocaleString('en-IN')} billed once · save ₹{((MONTHLY * 12) - ANNUAL_TOTAL).toLocaleString('en-IN')}
                            </span>
                          )}
                        </span>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: 36, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em', lineHeight: 1 }}>Custom</span>
                        <span style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Talk to us for a quote</span>
                      </>
                    )}
                  </div>

                  {/* CTA */}
                  <a
                    href={plan.href}
                    className="px-btn"
                    style={{
                      display: 'block', width: '100%', padding: '13px 0', borderRadius: 12, fontSize: 14, fontWeight: 700,
                      textAlign: 'center', textDecoration: 'none', marginBottom: 28,
                      background: isHighlighted ? '#fff' : plan.key === 'enterprise' ? '#0f172a' : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                      color: isHighlighted ? '#1a56db' : '#fff',
                      boxShadow: isHighlighted ? '0 2px 12px rgba(255,255,255,0.2)' : '0 2px 12px rgba(26,86,219,0.25)',
                    }}
                  >
                    {plan.cta}
                  </a>

                  {/* Feature list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {plan.features.map(f => (
                      <div key={f.text} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: f.included ? (isHighlighted ? 'rgba(74,222,128,0.2)' : '#dcfce7') : 'transparent',
                          border: f.included ? (isHighlighted ? '1px solid rgba(74,222,128,0.35)' : '1px solid #bbf7d0') : 'none',
                        }}>
                          {f.included ? (
                            <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke={isHighlighted ? '#4ade80' : '#16a34a'} strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                          ) : (
                            <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke={isHighlighted ? 'rgba(255,255,255,0.3)' : '#cbd5e1'} strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                          )}
                        </div>
                        <span style={{ fontSize: 13, color: isHighlighted ? (f.included ? '#e0f2fe' : 'rgba(255,255,255,0.35)') : (f.included ? '#374151' : '#94a3b8'), lineHeight: 1.5 }}>
                          {f.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Trust strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center', margin: '40px 0', padding: '20px 24px', background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0' }}>
            {['🔒 AES-256 encrypted', '🇮🇳 GST invoice included', '🇪🇺 EU Reg. 2023/1115 compliant', '💳 UPI · Cards · Net Banking', '🔄 Cancel anytime'].map(item => (
              <span key={item} style={{ fontSize: 12, color: '#475569', fontWeight: 500 }}>{item}</span>
            ))}
          </div>
        </div>

        {/* ── Feature comparison table ──────────────────────────────── */}
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 56px' }}>
          <h2 style={{ fontSize: 'clamp(20px,3vw,28px)', fontWeight: 800, color: '#0f172a', textAlign: 'center', margin: '0 0 32px', letterSpacing: '-0.02em' }}>
            What&apos;s in each plan
          </h2>
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ padding: '14px 20px', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Feature</div>
              {['Free', 'Pro', 'Enterprise'].map(h => (
                <div key={h} style={{ padding: '14px 16px', fontSize: 13, fontWeight: 700, color: h === 'Pro' ? '#1a56db' : '#0f172a', textAlign: 'center' }}>{h}</div>
              ))}
            </div>
            {[
              ['Shipments',               '3',          '200',           'Unlimited'],
              ['Farmers',                 '50',         '5,000',         'Unlimited'],
              ['Satellite checks',        '10',         '2,000',         'Unlimited'],
              ['DDS statements',          '3',          'Unlimited',     'Unlimited'],
              ['AI Compliance Advisor',   '—',          '✓',             '✓'],
              ['Certificate PDF',         '—',          '✓',             '✓'],
              ['TRACES NT XML export',    '—',          '✓',             '✓'],
              ['Supplier portal',         '—',          '✓',             '✓'],
              ['Custom integrations',     '—',          '—',             '✓'],
              ['Dedicated account mgr',   '—',          '—',             '✓'],
              ['White-label PDFs',        '—',          '—',             '✓'],
              ['Support',                 'Email',      'Priority email','Phone + WhatsApp'],
            ].map(([feature, free, pro, ent], i) => (
              <div key={feature} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', borderBottom: i < 11 ? '1px solid #f1f5f9' : 'none', background: i % 2 === 0 ? '#fff' : '#fafbff' }}>
                <div style={{ padding: '13px 20px', fontSize: 13, color: '#374151', fontWeight: 500 }}>{feature}</div>
                {[free, pro, ent].map((val, j) => (
                  <div key={j} style={{ padding: '13px 16px', fontSize: 13, color: val === '—' ? '#cbd5e1' : val === '✓' ? '#16a34a' : '#0f172a', textAlign: 'center', fontWeight: val === '✓' ? 700 : 400 }}>
                    {val}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ── FAQ ───────────────────────────────────────────────────── */}
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px 72px' }}>
          <h2 style={{ fontSize: 'clamp(20px,3vw,28px)', fontWeight: 800, color: '#0f172a', textAlign: 'center', margin: '0 0 32px', letterSpacing: '-0.02em' }}>
            Frequently asked questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {faqs.map((faq, i) => (
              <div key={i} style={{ background: '#fff', borderRadius: 12, border: '1.5px solid #e2e8f0', overflow: 'hidden' }}>
                <button
                  className="px-faq-btn"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  style={{ width: '100%', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                >
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{faq.q}</span>
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2" style={{ flexShrink: 0, transform: openFaq === i ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                {openFaq === i && (
                  <div style={{ padding: '0 20px 16px', fontSize: 13, color: '#64748b', lineHeight: 1.7 }}>{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── CTA footer ───────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(135deg,#1a56db,#2563eb,#1d4ed8)', padding: 'clamp(48px,7vw,80px) 24px', textAlign: 'center' }}>
          <div style={{ maxWidth: 580, margin: '0 auto' }}>
            <h2 style={{ fontSize: 'clamp(22px,4vw,36px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>
              Get EU-ready in 48 hours
            </h2>
            <p style={{ fontSize: 'clamp(14px,2vw,17px)', color: '#bfdbfe', margin: '0 0 32px', lineHeight: 1.65 }}>
              Start free — no credit card, no commitment. Upgrade when you need more capacity.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/signup" className="px-btn"
                style={{ padding: '14px 32px', background: '#fff', color: '#1a56db', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                Start free
              </a>
              <a href="/contact" className="px-btn"
                style={{ padding: '14px 32px', background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1.5px solid rgba(255,255,255,0.25)', borderRadius: 12, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>
                Talk to sales
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
