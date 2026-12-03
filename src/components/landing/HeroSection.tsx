'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  FileText,
  CheckCircle,
  MapPin,
  Broadcast,
  ShieldCheck,
  CalendarBlank,
  Warning,
  Sparkle,
} from '@phosphor-icons/react';

const SAMPLE_PLOTS = [
  {
    id: 'plot-104',
    tabLabel: 'Plot #104 · 3.2 ha (<4 ha)',
    estate: 'Chikmagalur Arabica Smallholder',
    region: 'Chikmagalur, Karnataka',
    area: '3.2 hectares',
    geometryRule: 'EUDR Art. 9: Single GPS Point (<4 ha)',
    coords: '13.3161° N, 75.7720° E (WGS 84)',
    ndvi2020: '0.74',
    ndviNow: '0.76',
    baselineLoss: '0.00% tree cover loss since Dec 31, 2020',
    source: 'ESA Sentinel-2 (10m) · Verified',
    xmlStatus: 'CLEARED · SHP-2026-041.xml',
    verdict: 'cleared' as const,
    points: 'M 44 68 L 110 40 L 176 54 L 164 114 L 78 122 Z',
    isPolygon: false,
  },
  {
    id: 'plot-218',
    tabLabel: 'Plot #218 · 6.8 ha (≥4 ha)',
    estate: 'Kodagu Robusta Estate Block B',
    region: 'Kodagu (Coorg), Karnataka',
    area: '6.8 hectares',
    geometryRule: 'EUDR Art. 9: Closed GeoJSON Polygon (≥4 ha)',
    coords: '6 vertices · Closed ring validated (WGS 84)',
    ndvi2020: '0.81',
    ndviNow: '0.80',
    baselineLoss: '0.00% tree cover loss since Dec 31, 2020',
    source: 'ESA Sentinel-2 (10m) · Verified',
    xmlStatus: 'CLEARED · SHP-2026-041.xml',
    verdict: 'cleared' as const,
    points: 'M 32 42 L 128 24 L 194 58 L 182 118 L 96 130 L 38 98 Z',
    isPolygon: true,
  },
  {
    id: 'plot-309',
    tabLabel: 'Plot #309 · 5.4 ha (Risk)',
    estate: 'Pre-Purchase Lot · Curing Works B',
    region: 'Hassan, Karnataka',
    area: '5.4 hectares',
    geometryRule: 'EUDR Art. 9: Missing Polygon + Forest Loss',
    coords: '12.9980° N, 76.1029° E · Overlap Detected',
    ndvi2020: '0.78',
    ndviNow: '0.39',
    baselineLoss: '14.2% canopy loss detected post-2020',
    source: 'ESA Sentinel-2 (10m) · Blocked',
    xmlStatus: 'HOLD ADVANCE · Blocked Pre-Purchase',
    verdict: 'held' as const,
    points: 'M 48 38 L 152 34 L 186 88 L 120 128 L 42 104 Z',
    isPolygon: true,
  },
];

export default function HeroSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const plot = SAMPLE_PLOTS[selectedIdx];
  const isCleared = plot.verdict === 'cleared';

  return (
    <section className="relative bg-[#f7f7f4] border-b border-[#e5e4de] overflow-hidden">
      {/* Subtle topographic grid + botanical radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e5e4de_1px,transparent_1px),linear-gradient(to_bottom,#e5e4de_1px,transparent_1px)] bg-[size:56px_56px] opacity-40 [mask-image:radial-gradient(ellipse_85%_70%_at_50%_15%,#000_45%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(15,76,58,0.09)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: 2035 Value Proposition & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#eaf2ee] border border-[#cce0d6] text-[#0f4c3a] text-xs font-bold tracking-wide uppercase mb-6">
              <Sparkle size={14} weight="duotone" />
              EUDR Customs Readiness · Built for India
            </div>

            <h1 className="font-[family-name:var(--font-outfit)] text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0d1411] tracking-tight leading-[1.05] mb-5">
              Clear EU Customs in{' '}
              <span className="text-[#0f4c3a] relative inline-block">
                4 Minutes
                <svg aria-hidden="true" viewBox="0 0 220 12" className="absolute -bottom-1.5 left-0 w-full h-3 text-emerald-500/40">
                  <path d="M 2 9 Q 110 1 218 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              , Not 4 Weeks.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              Screen aggregator lots <strong className="text-slate-900">before paying an advance</strong>, auto-heal broken GPS polygons, verify Dec 31, 2020 zero-deforestation via ESA Sentinel-2 (10m), and export TRACES NT XML—zero consultants required.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-4">
              <Link
                href="/signup"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white font-bold text-sm sm:text-base shadow-[0_8px_24px_rgba(15,76,58,0.28)] transition-all hover:-translate-y-0.5"
              >
                Start Free Compliance Check
                <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="/sample_report.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm sm:text-base border border-[#e5e4de] shadow-xs transition-all hover:-translate-y-0.5"
              >
                <FileText size={16} weight="duotone" className="text-[#0f4c3a]" />
                Sample Audit Dossier
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 mb-10">
              <span>Free for 3 shipments &amp; 50 farms</span>
              <span className="text-slate-300">•</span>
              <span>No credit card required</span>
              <span className="text-slate-300">•</span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-semibold text-[#0f4c3a] hover:underline underline-offset-2"
              >
                <CalendarBlank size={15} weight="duotone" />
                Book 15-min walkthrough
              </Link>
            </div>

            {/* Factual EUDR Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#e5e4de]">
              {[
                { val: 'Dec 31, 2020', sub: 'Legal cutoff baseline' },
                { val: '10m Sentinel-2', sub: 'ESA satellite resolution' },
                { val: 'Art. 9 & 12', sub: 'Polygon + 5-yr vault' },
                { val: 'TRACES NT', sub: 'Ready XML & GeoJSON' },
              ].map((m) => (
                <div key={m.val}>
                  <div className="font-[family-name:var(--font-outfit)] text-base sm:text-lg font-extrabold text-[#0d1411] tabular-nums">
                    {m.val}
                  </div>
                  <div className="text-xs text-slate-500">{m.sub}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Interactive Live Satellite Radar & Customs Gate */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-2xl bg-[#0d1411] text-white border border-white/10 shadow-[0_24px_60px_rgba(13,20,17,0.22)] overflow-hidden">
              {/* Top Console Bar */}
              <div className="px-4 py-3 bg-white/[0.04] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-mono font-semibold text-emerald-300">
                    SENTINEL-2 · LIVE EUDR VERIFIER
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  EPSG:4326 (WGS 84)
                </span>
              </div>

              {/* Interactive Plot Switcher */}
              <div className="px-4 pt-3 flex gap-1.5 flex-wrap">
                {SAMPLE_PLOTS.map((p, idx) => {
                  const active = selectedIdx === idx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`relative px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        active ? 'text-white' : 'text-slate-400 hover:text-white bg-white/[0.03]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-plot-pill"
                          className={`absolute inset-0 rounded-lg ${p.verdict === 'held' ? 'bg-amber-600/80' : 'bg-[#0f4c3a]'}`}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <span className="relative z-10">{p.tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Satellite Radar Canvas */}
              <div className="p-4">
                <div className="relative rounded-xl bg-[#070b09] border border-white/10 overflow-hidden h-52 flex items-center justify-center">
                  {/* Grid + Radar Sweep */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.08)_1px,transparent_1px)] bg-[size:24px_24px]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: ['-100%', '220%'] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
                    className={`pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b ${
                      isCleared ? 'from-transparent via-emerald-400/15 to-transparent' : 'from-transparent via-amber-400/20 to-transparent'
                    }`}
                  />

                  <AnimatePresence mode="wait">
                    <motion.svg
                      key={plot.id}
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.25 }}
                      viewBox="0 0 220 155"
                      className="w-60 h-44 relative z-10"
                    >
                      <path
                        d={plot.points}
                        fill={isCleared ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.25)'}
                        stroke={isCleared ? '#34d399' : '#fbbf24'}
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeDasharray={plot.isPolygon ? undefined : '5 4'}
                      />
                      {!plot.isPolygon && (
                        <circle cx="110" cy="82" r="5" fill="#34d399" stroke="#070b09" strokeWidth="2" />
                      )}
                    </motion.svg>
                  </AnimatePresence>

                  {/* Floating NDVI Telemetry Badge */}
                  <div className="absolute top-3 left-3 z-10 px-2.5 py-1.5 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-mono">
                    <div className="text-slate-400">NDVI 2020 → Now</div>
                    <div className={`font-bold ${isCleared ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {plot.ndvi2020} → {plot.ndviNow}
                    </div>
                  </div>

                  {/* Floating Customs Verdict Stamp */}
                  <div
                    className={`absolute bottom-3 right-3 z-10 px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-md ${
                      isCleared
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                        : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                    }`}
                  >
                    {isCleared ? <CheckCircle size={14} weight="fill" /> : <Warning size={14} weight="fill" />}
                    {plot.xmlStatus}
                  </div>
                </div>

                {/* Plot Metadata Readout */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-slate-400 text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1">
                      <MapPin size={12} weight="duotone" className="text-emerald-400" />
                      {plot.estate}
                    </div>
                    <div className="font-semibold text-white">{plot.region} · {plot.area}</div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5">{plot.coords}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <div className="text-slate-400 text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1">
                      <ShieldCheck size={12} weight="duotone" className={isCleared ? 'text-emerald-400' : 'text-amber-400'} />
                      {plot.geometryRule}
                    </div>
                    <div className={`font-semibold ${isCleared ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {plot.baselineLoss}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <Broadcast size={11} weight="duotone" /> {plot.source}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
