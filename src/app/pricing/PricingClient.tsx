'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, CaretDown, ShieldCheck, ArrowRight } from '@phosphor-icons/react';

const PLANS = [
  {
    key: 'pro',
    name: 'Pro Annual (Self-Serve)',
    tagline: 'Full traceability & EU buyer handoff for active exporters',
    priceMain: '₹89,000',
    priceSub: '/year · ~₹7,417/mo · GST invoice via Razorpay',
    cta: 'Start Pro Annual',
    href: '/signup?plan=pro',
    highlighted: false,
    badge: null,
    features: [
      'Up to 2,500 unique verified farms',
      '5,000 Sentinel-2 + SAR checks / year',
      '60 shipment evidence packs / year',
      'EU Buyer Handoff Passport (GeoJSON & DDS XML)',
      'Two-Lane Aggregator Silo Segregation',
      '5-Year Article 12 Audit Document Vault',
      '5 team seats & priority onboarding support',
    ],
  },
  {
    key: 'sprint',
    name: 'Rapid Readiness Sprint',
    tagline: 'Done-for-you onboarding & first EU buyer-ready shipment evidence dossier',
    priceMain: '₹1.0L – ₹2.5L',
    priceSub: 'one-time sprint · Fixed scope · GST invoice issued',
    cta: 'Book Readiness Sprint',
    href: '/contact?plan=readiness-sprint',
    highlighted: true,
    badge: 'Done-For-You Onboarding',
    features: [
      'Dedicated engineer cleans & validates your GPS/polygon CSV',
      'Full Dec 31, 2020 baseline + shade-coffee SAR verification',
      'EU Buyer Compliance Passport ready to share with importers',
      'Audit Dossier PDF, Excel Ledger, Handoff Summary XML & RFC 7946 GeoJSON',
      'Zero EU entity required — Buyer Handoff pack built for your importer',
      'Live 10-min walkthrough + team training & WhatsApp desk',
    ],
  },
  {
    key: 'whitelabel',
    name: 'Managed White-Label',
    tagline: 'Your own brand name, custom domain & SLA for exporters & trading houses',
    priceMain: 'From ₹2,50,000',
    priceSub: '/year · Custom farm & check bands · Dedicated SLA',
    cta: 'Request White-Label',
    href: '/contact?plan=managed-whitelabel',
    highlighted: false,
    badge: 'Own Brand',
    features: [
      'White-label EU Buyer Passport under your company name & colors',
      '10,000+ unique verified farms (contracted bands)',
      '25,000+ Sentinel-2 + SAR checks / year',
      'Custom ERP / API integrations & webhooks',
      'Dedicated compliance manager & field team onboarding',
      'Technical Accuracy SLA & priority WhatsApp desk',
    ],
  },
];

const FAQS = [
  {
    q: 'If I reuse the same 250 farms across 12 shipments, do they count as 3,000 farms?',
    a: 'No. We count unique verified farms by name and coordinates—so you can verify your farm network once and reuse those verified plots across multiple EU shipments.',
  },
  {
    q: 'What satellite data do you use for deforestation checks?',
    a: 'We use ESA Copernicus Sentinel-2 (10m) optical imagery paired with Sentinel-1 SAR radar to verify plots against the December 31, 2020 EUDR baseline, with shade-coffee false-positive protection.',
  },
  {
    q: 'Are there any setup or onboarding fees?',
    a: 'No. There are zero separate onboarding fees—guided setup is included on Pro Annual and Enterprise.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'UPI, credit/debit cards, net banking, and corporate transfers via Razorpay. A GST invoice is issued on every payment.',
  },
  {
    q: 'Do we need EU entity credentials for TRACES-NT?',
    a: 'No. Under EU Regulation 2023/1115, only your EU-established buyer/importer files directly inside TRACES-NT. We generate a Buyer Handoff Compliance Passport containing RFC 7946 GeoJSON, DDS XML, and a tamper-evident Audit Dossier PDF so your importer can file in minutes. Direct M2M TRACES-NT filing is also supported if your group holds an EU entity.',
  },
  {
    q: 'Can I start smaller with seasonal self-serve billing?',
    a: 'Yes — seasonal exporters can also start on our self-serve Growth plan at ₹24,999/quarter (up to 500 unique verified farms, 15 shipment packs/quarter) via Razorpay with an automated GST invoice.',
  },
];

export default function PricingClient() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div style={{ fontFamily: "'Inter',system-ui,sans-serif", background: '#f7f7f4', minHeight: '100dvh' }}>
      <style>{`
        @media (max-width: 1023px) { #px-pricing-wrap { margin-top: -56px !important; width: 100vw !important; } }
        @media (min-width: 1024px) { #px-pricing-wrap { margin-left: -220px !important; width: calc(100% + 220px) !important; } }
        * { box-sizing: border-box; }
      `}</style>

      <div id="px-pricing-wrap" style={{ width: '100%', paddingBottom: 80 }}>
        {/* Hero */}
        <div style={{ background: '#0d1411', padding: 'clamp(56px,8vw,88px) 24px clamp(40px,6vw,64px)', textAlign: 'center' }}>
          <div style={{ maxWidth: 680, margin: '0 auto' }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 800, color: '#34d399', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>
              EU Regulation 2023/1115
            </span>
            <h1 style={{ fontSize: 'clamp(28px,5vw,46px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em', lineHeight: 1.12 }}>
              Dec 31 EUDR Readiness &amp; Managed White-Label.
            </h1>
            <p style={{ fontSize: 'clamp(15px,2vw,17px)', color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>
              Get your EU Buyer Compliance Passport, GeoJSON, and DDS XML shipment-ready in days—not months. Self-serve plans also available.
            </p>
          </div>
        </div>

        {/* Plan cards */}
        <div style={{ maxWidth: 1140, margin: '0 auto', padding: 'clamp(24px,5vw,40px) clamp(14px,3vw,24px) 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(290px,100%),1fr))', gap: 22, alignItems: 'stretch' }}>
            {PLANS.map((plan) => (
              <div
                key={plan.key}
                style={{
                  background: plan.highlighted ? '#0d1411' : '#fff',
                  color: plan.highlighted ? '#fff' : '#0d1411',
                  border: plan.highlighted ? '2px solid #0f4c3a' : '1px solid #e5e4de',
                  borderRadius: 20,
                  padding: '30px 26px',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: plan.highlighted ? '0 16px 40px rgba(13,20,17,0.2)' : '0 2px 12px rgba(15,23,42,0.04)',
                }}
              >
                {plan.badge && (
                  <div style={{ position: 'absolute', top: -12, left: 24, background: '#0f4c3a', color: '#fff', fontSize: 10, fontWeight: 800, padding: '4px 12px', borderRadius: 99, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    {plan.badge}
                  </div>
                )}

                <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: plan.highlighted ? '#34d399' : '#0f4c3a', margin: '0 0 6px' }}>{plan.name}</p>
                <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{plan.priceMain}</div>
                <p style={{ fontSize: 12, color: plan.highlighted ? '#94a3b8' : '#64748b', margin: '4px 0 10px' }}>{plan.priceSub}</p>
                <p style={{ fontSize: 13, color: plan.highlighted ? '#cbd5e1' : '#475569', margin: '0 0 22px' }}>{plan.tagline}</p>

                <Link
                  href={plan.href}
                  style={{
                    display: 'block', width: '100%', padding: '12px 0', borderRadius: 12, fontSize: 13, fontWeight: 700,
                    textAlign: 'center', textDecoration: 'none', marginBottom: 22,
                    background: plan.highlighted ? '#0f4c3a' : '#f7f7f4',
                    color: plan.highlighted ? '#fff' : '#0d1411',
                    border: plan.highlighted ? 'none' : '1px solid #e5e4de',
                  }}
                >
                  {plan.cta}
                </Link>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                  {plan.features.map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 13, color: plan.highlighted ? '#e2e8f0' : '#374151' }}>
                      <Check size={15} weight="bold" color={plan.highlighted ? '#34d399' : '#0f4c3a'} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Seasonal Self-Serve + Free Lead Magnet */}
          <div style={{ marginTop: 22, textAlign: 'center', fontSize: 13, color: '#475569' }}>
            Seasonal exporter looking for a smaller self-serve starter?{' '}
            <Link href="/signup?plan=growth" style={{ color: '#0f4c3a', fontWeight: 700, textDecoration: 'underline' }}>
              Start Growth Self-Serve (₹24,999/quarter)
            </Link>{' '}
            via Razorpay · GST invoice included.
          </div>

          <div style={{ marginTop: 20, background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: '#eaf2ee', color: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={22} weight="duotone" />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0d1411' }}>Want to test our satellite accuracy before buying?</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>Run a complimentary 5-plot Pre-Purchase Satellite Check on your own farm coordinates—no card required.</p>
              </div>
            </div>
            <Link href="/signup" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10, border: '1px solid #e5e4de', background: '#f7f7f4', color: '#0f4c3a', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
              Test 5 Farm Plots Free <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          {/* FAQ */}
          <div style={{ maxWidth: 760, margin: '48px auto 0' }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0d1411', textAlign: 'center', margin: '0 0 20px' }}>Frequently Asked Questions</h2>
            <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, overflow: 'hidden' }}>
              {FAQS.map((item, idx) => (
                <div key={item.q} style={{ borderBottom: idx < FAQS.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    style={{ width: '100%', padding: '16px 20px', background: 'none', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                  >
                    <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{item.q}</span>
                    <CaretDown size={16} weight="bold" color="#64748b" style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
                  </button>
                  {openFaq === idx && (
                    <div style={{ padding: '0 20px 16px', fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
