'use client';

import { motion } from 'motion/react';
import {
  ShieldCheck,
  DeviceMobile,
  Warehouse,
  WhatsappLogo,
  LockKey,
  GlobeHemisphereEast,
} from '@phosphor-icons/react';

const BENTO_FEATURES = [
  {
    title: 'Pre-Purchase Risk Gate',
    desc: 'Screen aggregator GeoJSON, KML, CSV, or Excel lots against Sentinel-2 and mass-balance yield ceilings before paying an advance.',
    badge: 'Capital Protection',
    icon: ShieldCheck,
    span: 'md:col-span-2',
    dark: true,
  },
  {
    title: 'Offline Field Capture PWA',
    desc: 'Walk farm boundaries offline with HDOP ≤15m spike filtering and IndexedDB sync.',
    badge: 'Zero Signal Needed',
    icon: DeviceMobile,
    span: 'md:col-span-1',
    dark: false,
  },
  {
    title: 'Two-Lane Silo Segregation',
    desc: 'Physically separate verified EU-clean lots from unverified intake with automatic contamination locks.',
    badge: 'Aggregators & Mills',
    icon: Warehouse,
    span: 'md:col-span-1',
    dark: false,
  },
  {
    title: 'WhatsApp 1-Tap Collection',
    desc: 'Send magic GPS capture links to suppliers and village collectors over WhatsApp—no app install required.',
    badge: 'No App Install Needed',
    icon: WhatsappLogo,
    span: 'md:col-span-1',
    dark: false,
  },
  {
    title: '5-Year Article 12 Vault',
    desc: 'Every TRACES NT XML, RFC 7946 GeoJSON, and land record is stamped with 5-year EUDR retention.',
    badge: 'Audit-Proof',
    icon: LockKey,
    span: 'md:col-span-1',
    dark: false,
  },
  {
    title: 'EU Buyer Verification Passport',
    desc: 'Share a live, verifiable compliance link with European importers and customs brokers in one click.',
    badge: 'Instant Trust',
    icon: GlobeHemisphereEast,
    span: 'md:col-span-3',
    dark: false,
  },
];

export default function FeaturesGrid() {
  return (
    <section id="platform" className="bg-white py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-2">
            Platform Architecture
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-3">
            Built for Indian agricultural reality. Engineered for EU customs.
          </h2>
          <p className="text-base text-slate-600">
            Every edge case—from multi-tier mandi aggregators to shade-grown Chikmagalur coffee—is handled natively.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BENTO_FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                whileHover={{ y: -4 }}
                className={`${f.span} rounded-2xl p-6 border transition-shadow ${
                  f.dark
                    ? 'bg-[#0d1411] text-white border-white/10 shadow-lg'
                    : 'bg-[#f7f7f4] text-[#0d1411] border-[#e5e4de] hover:bg-white hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      f.dark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#eaf2ee] text-[#0f4c3a]'
                    }`}
                  >
                    <Icon size={22} weight="duotone" />
                  </div>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                      f.dark
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/20'
                        : 'bg-white text-[#0f4c3a] border border-[#e5e4de]'
                    }`}
                  >
                    {f.badge}
                  </span>
                </div>
                <h3 className="font-[family-name:var(--font-outfit)] text-lg font-extrabold mb-2">
                  {f.title}
                </h3>
                <p className={`text-sm leading-relaxed ${f.dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {f.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
