'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Wrench,
  Broadcast,
  FileCode,
  CheckCircle,
  ArrowRight,
} from '@phosphor-icons/react';

const STAGES = [
  {
    id: 'pre-purchase',
    step: '01',
    title: 'Pre-Purchase Gate',
    subtitle: 'Screen before paying an advance',
    icon: ShieldCheck,
    headline: 'Stop risky lots at the mandi gate — before capital leaves your account.',
    desc: 'Drop any middleman GeoJSON, KML, CSV, or Excel file. NatureXpress checks 2020 baseline forest cover, duplicate/overlapping plots, and mass-balance yield ceiling in seconds.',
    bullets: [
      'Instant SAFE TO PROCEED vs HOLD ADVANCE verdict',
      'Detects inflated yield vs verified hectares',
      '1-click WhatsApp verdict summary for aggregators',
    ],
    previewTitle: 'PRE-PURCHASE VERDICT · HS 0901.11',
    previewLines: [
      { label: 'Lot Offered', value: '2,000 kg Arabica Parchment', tone: 'text-white' },
      { label: 'Verified Capacity Ceiling', value: '2,480 kg (4 plots · 3.1 ha)', tone: 'text-emerald-400' },
      { label: 'Duplicate Coordinates', value: '0 overlaps detected', tone: 'text-emerald-400' },
      { label: 'Verdict', value: 'SAFE TO PROCEED (100%)', tone: 'text-emerald-300 font-bold' },
    ],
  },
  {
    id: 'geo-healer',
    step: '02',
    title: 'Geo-Healer & Field PWA',
    subtitle: 'Fix broken polygons in 1 click',
    icon: Wrench,
    headline: 'Turn messy WhatsApp KMLs & offline walks into RFC 7946 GeoJSON.',
    desc: 'Field officers walk boundaries offline (HDOP-gated at ≤15m accuracy). Our 1-Click Geo-Healer automatically repairs swapped [lat, lng], unclosed rings, UTM coordinates, and bow-tie intersections.',
    bullets: [
      'Works 100% offline via IndexedDB on any Android/iOS browser',
      'Auto-converts acres to hectares on CSV/Excel import',
      'Enforces EUDR Article 9 polygon rules for plots > 4 ha',
    ],
    previewTitle: '1-CLICK GEO-HEALER · TOPOLOGY ENGINE',
    previewLines: [
      { label: 'Input Format', value: 'Google Earth KML (unclosed ring)', tone: 'text-amber-300' },
      { label: 'Fixes Applied', value: 'Swapped [lat,lng] · Closed ring · Winding', tone: 'text-emerald-400' },
      { label: 'Output Standard', value: 'RFC 7946 GeoJSON (EPSG:4326)', tone: 'text-emerald-400' },
      { label: 'Status', value: 'READY FOR SATELLITE CHECK', tone: 'text-emerald-300 font-bold' },
    ],
  },
  {
    id: 'satellite',
    step: '03',
    title: 'Sentinel-2 Verification',
    subtitle: 'Dec 31, 2020 baseline proof',
    icon: Broadcast,
    headline: '10-meter ESA Sentinel-2 verification with shade-grown false-positive defense.',
    desc: 'Every coordinate and polygon is checked against the December 31, 2020 deforestation cutoff. Shade-grown Indian coffee & cloud artifacts are automatically cross-checked to prevent false port holds.',
    bullets: [
      'Real-time NDVI 2020 vs Current comparison',
      'Automatic shade/cloud false-positive mitigation',
      'Live status updates across your Farms & Map view',
    ],
    previewTitle: 'ESA SENTINEL-2 · 10M IMAGERY',
    previewLines: [
      { label: 'Baseline Cutoff', value: 'Dec 31, 2020 (EU 2023/1115)', tone: 'text-white' },
      { label: 'NDVI Change', value: '0.76 (2020) → 0.78 (Current)', tone: 'text-emerald-400' },
      { label: 'Forest Loss', value: '0.00% deforestation detected', tone: 'text-emerald-400' },
      { label: 'Verdict', value: 'COMPLIANT · ZERO RISK', tone: 'text-emerald-300 font-bold' },
    ],
  },
  {
    id: 'traces',
    step: '04',
    title: 'TRACES NT & Passport',
    subtitle: 'Customs XML + 5-yr vault',
    icon: FileCode,
    headline: 'Export TRACES NT XML, EU Buyer Passports, and archive for 5 years.',
    desc: 'Generate customs-ready Due Diligence Statements (DDS) with your EORI, HS code, and GeoJSON payload, share a live verification link with EU buyers, and lock every record in your Article 12 Vault.',
    bullets: [
      'TRACES NT XML & RFC 7946 GeoJSON 1-click download',
      'Shareable EU Buyer Verification Passport URL',
      'Immutable 5-year EUDR Article 12 retention timestamps',
    ],
    previewTitle: 'TRACES NT · DDS PACKAGE',
    previewLines: [
      { label: 'DDS Reference', value: 'NX-DDS-2026-00419', tone: 'text-white' },
      { label: 'Operator EORI', value: 'IN1234567890123 · Verified', tone: 'text-emerald-400' },
      { label: 'Artifacts', value: 'TRACES XML + GeoJSON + Buyer Passport', tone: 'text-emerald-400' },
      { label: 'Article 12 Vault', value: 'Archived · Retain until Dec 2031', tone: 'text-emerald-300 font-bold' },
    ],
  },
];

export default function WorkflowTabs() {
  const [activeId, setActiveId] = useState(STAGES[0].id);
  const stage = STAGES.find((s) => s.id === activeId) ?? STAGES[0];

  return (
    <section id="how-it-works" className="bg-white py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-2">
            End-to-End Pipeline
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-3">
            From farm gate to Rotterdam customs in 4 automated stages.
          </h2>
          <p className="text-base text-slate-600">
            Click any stage to inspect the live telemetry and regulatory checks NatureXpress runs under the hood.
          </p>
        </div>

        {/* Interactive Stage Selector */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-8">
          {STAGES.map((s) => {
            const Icon = s.icon;
            const active = s.id === activeId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveId(s.id)}
                className={`relative text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'border-[#0f4c3a] bg-[#eaf2ee]/70 shadow-xs'
                    : 'border-[#e5e4de] bg-[#fafaf8] hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[11px] font-mono font-bold ${active ? 'text-[#0f4c3a]' : 'text-slate-400'}`}>
                    STEP {s.step}
                  </span>
                  <Icon size={18} weight="duotone" className={active ? 'text-[#0f4c3a]' : 'text-slate-400'} />
                </div>
                <div className="text-sm font-bold text-[#0d1411]">{s.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{s.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Stage Detail Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={stage.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#f7f7f4] border border-[#e5e4de] rounded-3xl p-6 sm:p-10"
          >
            <div className="lg:col-span-6 space-y-5">
              <h3 className="font-[family-name:var(--font-outfit)] text-xl sm:text-2xl font-extrabold text-[#0d1411] leading-snug">
                {stage.headline}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {stage.desc}
              </p>
              <ul className="space-y-2.5">
                {stage.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-slate-800 font-medium">
                    <CheckCircle size={18} weight="duotone" className="text-[#0f4c3a] shrink-0 mt-0.5" />
                    {b}
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <a
                  href="/signup"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] hover:underline underline-offset-4"
                >
                  Try {stage.title} free <ArrowRight size={15} weight="bold" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-[#0d1411] text-white border border-white/10 p-5 shadow-xl">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                  <span className="text-[11px] font-mono font-bold text-emerald-400 tracking-wider">
                    {stage.previewTitle}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/20">
                    AUTOMATED
                  </span>
                </div>
                <div className="space-y-3">
                  {stage.previewLines.map((line) => (
                    <div key={line.label} className="flex items-center justify-between gap-4 py-2 border-b border-white/5 last:border-none text-xs">
                      <span className="text-slate-400">{line.label}</span>
                      <span className={`font-mono text-right ${line.tone}`}>{line.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
