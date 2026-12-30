'use client';

import Link from 'next/link';
import { Check, ArrowRight, ShieldCheck } from '@phosphor-icons/react';

const PLANS = [
  {
    key: 'pro',
    name: 'Pro Annual (Self-Serve)',
    tagline: 'Full traceability & EU buyer handoff for active exporters',
    price: '₹89,000',
    period: '/year',
    subNote: '~₹7,417/month · GST invoice via Razorpay',
    cta: 'Start Pro Annual',
    href: '/signup?plan=pro',
    recommended: false,
    badge: null,
    included: [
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
    price: '₹1.0L – ₹2.5L',
    period: 'one-time',
    subNote: 'Fixed scope · Dedicated engineer · GST invoice issued',
    cta: 'Book Readiness Sprint',
    href: '/contact?plan=readiness-sprint',
    recommended: true,
    badge: 'Done-For-You Onboarding',
    included: [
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
    tagline: 'Your own brand name, custom domain & SLA for trading houses',
    price: 'From ₹2,50,000',
    period: '/year',
    subNote: 'Own-brand passport · Contracted bands · Dedicated SLA',
    cta: 'Request White-Label',
    href: '/contact?plan=managed-whitelabel',
    recommended: false,
    badge: 'Own Brand',
    included: [
      'White-label EU Buyer Passport under your company name & colors',
      '10,000+ unique verified farms (contracted bands)',
      '25,000+ Sentinel-2 + SAR checks / year',
      'Custom ERP / API integrations & webhooks',
      'Dedicated compliance manager & field training',
      'Technical Accuracy SLA & priority WhatsApp desk',
    ],
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="bg-white py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-3">
            Pricing
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-4">
            Rapid Readiness Sprint &amp; Managed White-Label.
          </h2>
          <p className="text-base text-slate-600">
            Shipment-ready EU Buyer Passports, GeoJSON, and DDS XML before the deadline. Self-serve annual &amp; quarterly options also available.
          </p>
        </div>

        {/* 3-Column Paid Pricing Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-6xl mx-auto items-stretch">
          {PLANS.map((plan) => (
            <div
              key={plan.key}
              className={`relative rounded-2xl p-6 sm:p-7 flex flex-col bg-white transition-all hover:-translate-y-1 ${
                plan.recommended
                  ? 'border-2 border-[#0f4c3a] shadow-[0_12px_36px_rgba(15,76,58,0.12)]'
                  : 'border border-[#e5e4de] hover:shadow-md'
              }`}
            >
              {plan.badge && (
                <div className={`absolute -top-3 left-6 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                  plan.recommended ? 'bg-[#0f4c3a] text-white' : 'bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6]'
                }`}>
                  {plan.badge}
                </div>
              )}

              <div className="mb-5">
                <h3 className="font-[family-name:var(--font-outfit)] text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {plan.name}
                </h3>
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 mb-1">
                  <span className="font-[family-name:var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight tabular-nums">
                    {plan.price}
                  </span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
                <p className="text-xs font-medium text-[#0f4c3a] mb-2">{plan.subNote}</p>
                <p className="text-sm text-slate-600">{plan.tagline}</p>
              </div>

              <Link
                href={plan.href}
                className={`w-full text-center py-2.5 px-4 rounded-xl text-sm font-bold transition-colors mb-6 ${
                  plan.recommended
                    ? 'bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white shadow-xs'
                    : 'bg-[#f7f7f4] hover:bg-[#eaf2ee] text-slate-900 border border-[#e5e4de]'
                }`}
              >
                {plan.cta}
              </Link>

              <div className="space-y-2.5 flex-1">
                {plan.included.map((feat) => (
                  <div key={feat} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check size={16} weight="bold" className="text-[#0f4c3a] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Seasonal Self-Serve Note */}
        <p className="text-center text-xs text-slate-600 mt-8">
          Seasonal exporter? You can also start on our self-serve{' '}
          <Link href="/signup?plan=growth" className="font-bold text-[#0f4c3a] underline">
            Growth Plan (₹24,999/quarter)
          </Link>{' '}
          via Razorpay with an automated GST invoice.
        </p>

        {/* Marketing Lead Magnet Strip (NOT a Free Plan tier) */}
        <div className="max-w-4xl mx-auto mt-5 rounded-2xl bg-[#f7f7f4] border border-[#e5e4de] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#eaf2ee] text-[#0f4c3a] flex items-center justify-center shrink-0">
              <ShieldCheck size={22} weight="duotone" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0d1411]">
                Want to test our satellite accuracy before buying?
              </p>
              <p className="text-xs text-slate-600">
                Run a complimentary 5-plot Pre-Purchase Satellite Check on your own farm coordinates—no credit card required.
              </p>
            </div>
          </div>
          <Link
            href="/signup"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#e5e4de] hover:border-[#0f4c3a] text-xs font-bold text-[#0f4c3a] whitespace-nowrap transition-colors"
          >
            Test 5 Farm Plots Free <ArrowRight size={14} weight="bold" />
          </Link>
        </div>

        {/* Quiet EU Importer Routing Link (keeps main landing page INR-only) */}
        <p className="text-center text-xs text-slate-500 mt-5">
          Importing into the EU?{' '}
          <Link href="/pricing?region=eu" className="font-semibold text-[#0f4c3a] hover:underline">
            View EU Importer Desk pricing (EUR) →
          </Link>
        </p>
      </div>
    </section>
  );
}
