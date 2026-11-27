'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Lock, ArrowRight } from 'lucide-react';

const MONTHLY_PRICE = 4999;
const ANNUAL_MONTHLY = 3999;
const ANNUAL_TOTAL = 47990;

const PLANS = [
  {
    key: 'free',
    name: 'Free',
    tagline: 'Try NatureXpress with a small export batch',
    monthlyPrice: '₹0',
    annualPrice: '₹0',
    period: 'forever',
    cta: 'Start Free — No Card',
    href: '/signup',
    recommended: false,
    included: [
      '3 shipments',
      '50 farmers total',
      '10 satellite deforestation checks',
      '3 DDS statements',
      'Farm map view',
      'Basic compliance dashboard',
    ],
    excluded: [
      'Pre-Submission Risk Engine',
      'Certificate PDF export',
      'TRACES NT XML export',
      'Supplier portal with magic links',
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    tagline: 'Full compliance workflow for regular EU exporters',
    monthlyPrice: `₹${MONTHLY_PRICE.toLocaleString('en-IN')}`,
    annualPrice: `₹${ANNUAL_MONTHLY.toLocaleString('en-IN')}`,
    period: '/month',
    cta: 'Start with Pro',
    href: '/signup?plan=pro',
    recommended: true,
    included: [
      '200 shipments',
      '5,000 farmers total',
      '2,000 satellite deforestation checks',
      'Unlimited DDS statements',
      'Bulk CSV import & farm map view',
      'Full dashboard & analytics',
      'Pre-Submission Risk Engine',
      'Certificate PDF export',
      'TRACES NT XML export',
      'Supplier portal with magic links',
    ],
    excluded: [],
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    tagline: 'Built for large exporters and trading houses',
    monthlyPrice: 'Custom',
    annualPrice: 'Custom',
    period: '',
    cta: 'Contact Sales',
    href: '/contact',
    recommended: false,
    included: [
      'Unlimited shipments & farmers',
      'Unlimited satellite checks',
      'Unlimited DDS statements',
      'All Pro features included',
      'Custom ERP / API integrations',
      'Dedicated account manager & SLA',
      'White-label PDF option',
      'Onboarding & team training',
      'Priority phone & WhatsApp support',
    ],
    excluded: [],
  },
];

export default function PricingSection() {
  const [annual, setAnnual] = useState(false);

  return (
    <section id="pricing" className="bg-white py-16 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700 mb-3">
            Pricing
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-base text-slate-600 mb-7">
            Start free. Upgrade when you need TRACES NT XML export, bulk CSV imports, or
            higher shipment volume. GST invoice issued on all paid plans.
          </p>

          {/* Monthly / Annual Billing Toggle */}
          <div className="inline-flex items-center gap-3 p-1.5 rounded-full bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                !annual ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                annual ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* 3-Column Pricing Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl mx-auto items-stretch">
          {PLANS.map((plan) => {
            const displayPrice = annual ? plan.annualPrice : plan.monthlyPrice;
            return (
              <div
                key={plan.key}
                className={`relative rounded-2xl p-6 sm:p-7 flex flex-col bg-white ${
                  plan.recommended
                    ? 'border-2 border-blue-700 shadow-sm'
                    : 'border border-slate-200'
                }`}
              >
                {plan.recommended && (
                  <div className="absolute -top-3 left-6 px-3 py-0.5 rounded-full bg-blue-700 text-white text-[11px] font-bold uppercase tracking-wider">
                    Recommended
                  </div>
                )}

                <div className="mb-5">
                  <h3 className="font-[family-name:var(--font-outfit)] text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline gap-1.5 mb-1">
                    <span className="font-[family-name:var(--font-outfit)] text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                      {displayPrice}
                    </span>
                    {plan.period && (
                      <span className="text-sm text-slate-500">{plan.period}</span>
                    )}
                  </div>
                  {plan.key === 'pro' && annual ? (
                    <p className="text-xs font-medium text-emerald-700 mb-2">
                      Billed ₹{ANNUAL_TOTAL.toLocaleString('en-IN')}/year
                    </p>
                  ) : (
                    <div className="h-4 mb-2" />
                  )}
                  <p className="text-sm text-slate-600">{plan.tagline}</p>
                </div>

                <Link
                  href={plan.href}
                  className={`w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors mb-6 ${
                    plan.recommended
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200'
                  }`}
                >
                  {plan.cta}
                </Link>

                <div className="space-y-2.5 flex-1">
                  {plan.included.map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                  {plan.excluded.map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5 text-sm text-slate-400">
                      <Lock className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-8">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
          >
            Compare all plans &amp; billing details
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
