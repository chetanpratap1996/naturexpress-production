'use client';

import { motion } from 'motion/react';
import {
  CurrencyInr,
  Anchor,
  TreeEvergreen,
  WhatsappLogo,
  ArrowRight,
} from '@phosphor-icons/react';
import Link from 'next/link';

const PAIN_POINTS = [
  {
    icon: CurrencyInr,
    tag: 'Advance Risk',
    title: '₹15L+ advances paid before checking the farms',
    problem:
      'Middlemen and curing works often submit recycled or overlapping GPS pins. Once your advance leaves the bank, any deforested plot in the lot becomes your liability.',
    fix: 'Pre-Purchase Gate screens every KML/CSV lot against Sentinel-2 and yield ceilings before you pay.',
  },
  {
    icon: Anchor,
    tag: 'Port Clearance',
    title: 'Containers held at Rotterdam & Hamburg customs',
    problem:
      'A single unclosed polygon (>4 ha) or missing TRACES NT GeoJSON/DDS reference can freeze a container at the EU border—costing daily demurrage, buyer rejection, and up to 4% turnover penalties.',
    fix: 'Automated Article 9 validation, RFC 7946 GeoJSON & EU Buyer Handoff package in minutes.',
  },
  {
    icon: TreeEvergreen,
    tag: 'False Positives',
    title: 'Shade-grown Indian coffee flagged as deforestation',
    problem:
      'Generic global satellite tools confuse Chikmagalur & Coorg silver-oak shade pruning or monsoon cloud cover with illegal forest clearing—triggering unnecessary buyer holds.',
    fix: 'India-calibrated ESA Sentinel-2 (10m) checks with shade-canopy & cloud artifact defense.',
  },
  {
    icon: WhatsappLogo,
    tag: 'Farmer Adoption',
    title: 'Why farmers refuse other EUDR tools (and love ours)',
    problem:
      'Farmers fear tax notices, refuse to install English-only apps, and get zero benefit from sharing their land GPS—leaving exporters stuck with blurry WhatsApp pins and missing polygons.',
    fix: 'Farmers get a 5-language Kisan Digital Passport, Bankable Farm Khata (for KCC loans), and a Tax-Safe Privacy Guarantee via 1-tap WhatsApp link.',
  },
];

export default function PainPointsSection() {
  return (
    <section className="bg-[#f7f7f4] py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-2">
              The Real Cost of Manual Compliance
            </p>
            <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight">
              Why Indian exporters lose money before their container even sails.
            </h2>
          </div>
          <Link
            href="/signup"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] hover:underline underline-offset-4 shrink-0"
          >
            Test 5 farm plots free <ArrowRight size={15} weight="bold" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PAIN_POINTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="rounded-2xl bg-white border border-[#e5e4de] p-6 sm:p-7 flex flex-col justify-between shadow-2xs hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/70 text-rose-700 flex items-center justify-center">
                      <Icon size={20} weight="duotone" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#f7f7f4] text-slate-600 border border-[#e5e4de]">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="font-[family-name:var(--font-outfit)] text-lg font-extrabold text-[#0d1411] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {item.problem}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#e5e4de] flex items-start gap-2 text-xs sm:text-sm font-semibold text-[#0f4c3a]">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <span>{item.fix}</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
