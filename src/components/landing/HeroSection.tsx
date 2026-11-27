'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FileText,
  CheckCircle2,
  MapPin,
  Satellite,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

const SAMPLE_PLOTS = [
  {
    id: 'plot-104',
    tabLabel: 'Plot #104 · 3.2 ha (<4 ha)',
    estate: 'Chikmagalur Arabica Smallholder',
    region: 'Chikmagalur, Karnataka',
    area: '3.2 hectares',
    geometryRule: 'EUDR Art. 9: Single GPS Point (<4 ha)',
    coords: '13.3161° N, 75.7720° E (WGS 84)',
    baselineLoss: '0.00% tree cover loss since Dec 31, 2020',
    source: 'ESA Sentinel-2 (10m) · Verified',
    xmlStatus: 'Included in SHP-2026-041.xml',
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
    baselineLoss: '0.00% tree cover loss since Dec 31, 2020',
    source: 'ESA Sentinel-2 (10m) · Verified',
    xmlStatus: 'Included in SHP-2026-041.xml',
    points: 'M 32 42 L 128 24 L 194 58 L 182 118 L 96 130 L 38 98 Z',
    isPolygon: true,
  },
];

export default function HeroSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const plot = SAMPLE_PLOTS[selectedIdx];

  return (
    <section className="relative bg-white border-b border-slate-200 overflow-hidden">
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_20%,#000_55%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Value Proposition & CTAs */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold tracking-wide uppercase mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              EU Deforestation Regulation (2023/1115)
            </div>

            <h1 className="font-[family-name:var(--font-outfit)] text-3xl sm:text-5xl lg:text-[52px] font-extrabold text-slate-900 tracking-tight leading-[1.08] mb-5">
              EUDR Due Diligence &amp; TRACES NT Filing for Indian Exporters.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-8">
              Validate smallholder GPS coordinates and estate polygons, run ESA Sentinel-2
              deforestation checks against the December 31, 2020 baseline, and export
              audit-ready TRACES NT XML packages in minutes—without spreadsheets or
              external consultants.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-4">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm sm:text-base shadow-sm transition-colors"
              >
                Start Free Compliance Check
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="/sample_report.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm sm:text-base border border-slate-300 transition-colors"
              >
                <FileText className="w-4 h-4 text-slate-600" />
                View Sample Audit Report
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 mb-10">
              <span>Free for up to 3 shipments &amp; 50 farmers</span>
              <span className="text-slate-300">•</span>
              <span>No credit card required</span>
              <span className="text-slate-300">•</span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 underline underline-offset-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                Book a 15-min walkthrough
              </Link>
            </div>

            {/* Factual EUDR Technical Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-200">
              <div>
                <div className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900">
                  Dec 31, 2020
                </div>
                <div className="text-xs text-slate-500">Legal cutoff baseline</div>
              </div>
              <div>
                <div className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900">
                  10m Sentinel-2
                </div>
                <div className="text-xs text-slate-500">Satellite imagery</div>
              </div>
              <div>
                <div className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900">
                  27 EU States
                </div>
                <div className="text-xs text-slate-500">TRACES NT schema</div>
              </div>
              <div>
                <div className="font-[family-name:var(--font-outfit)] text-lg font-bold text-slate-900">
                  5-Year Archive
                </div>
                <div className="text-xs text-slate-500">Art. 4 audit retention</div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Compliance & Polygon Verification Preview */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              {/* Card Header */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Live Verification Preview
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    Shipment SHP-2026-041 · Hamburg, DE
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  DDS Ready
                </span>
              </div>

              {/* Plot Rule Switcher (Demonstrates <4 ha vs >=4 ha expertise) */}
              <div className="px-5 pt-4">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {SAMPLE_PLOTS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        selectedIdx === idx
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.tabLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clean Satellite Plot Visual */}
              <div className="p-5 space-y-4">
                <div className="relative h-40 rounded-xl bg-emerald-950/5 border border-slate-200 overflow-hidden flex items-center justify-center">
                  {/* Subtle coordinate grid */}
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 240 150"
                    role="img"
                    aria-label={`Geolocation verification preview for ${plot.estate}`}
                  >
                    <defs>
                      <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                        <path
                          d="M 24 0 L 0 0 0 24"
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="0.8"
                        />
                      </pattern>
                    </defs>
                    <rect width="240" height="150" fill="#f8fafc" />
                    <rect width="240" height="150" fill="url(#grid)" />

                    {/* Plot Polygon / Boundary */}
                    <path
                      d={plot.points}
                      fill="rgba(21, 128, 61, 0.14)"
                      stroke="#15803d"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />

                    {/* Single Point Marker for <4 ha or Vertex markers for >=4 ha */}
                    {plot.isPolygon ? (
                      <>
                        <circle cx="32" cy="42" r="3" fill="#1d4ed8" />
                        <circle cx="128" cy="24" r="3" fill="#1d4ed8" />
                        <circle cx="194" cy="58" r="3" fill="#1d4ed8" />
                        <circle cx="182" cy="118" r="3" fill="#1d4ed8" />
                        <circle cx="96" cy="130" r="3" fill="#1d4ed8" />
                        <circle cx="38" cy="98" r="3" fill="#1d4ed8" />
                      </>
                    ) : (
                      <>
                        <circle cx="112" cy="80" r="10" fill="rgba(29, 78, 216, 0.15)" />
                        <circle cx="112" cy="80" r="4" fill="#1d4ed8" />
                      </>
                    )}
                  </svg>

                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-white/95 border border-slate-200 text-[11px] font-semibold text-slate-700 shadow-2xs">
                    {plot.area}
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-white/95 border border-emerald-200 text-[11px] font-semibold text-emerald-800 shadow-2xs">
                    0% Deforestation
                  </div>
                </div>

                {/* Structured Verification Details */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Plot &amp; Region
                    </span>
                    <span className="font-semibold text-slate-900 text-right">
                      {plot.estate} · {plot.region}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      Geometry Rule
                    </span>
                    <span className="font-medium text-slate-800 text-right">
                      {plot.geometryRule}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 flex items-center gap-1.5 shrink-0">
                      <Satellite className="w-3.5 h-3.5 text-slate-400" />
                      Baseline Check
                    </span>
                    <span className="font-semibold text-emerald-700 text-right">
                      {plot.baselineLoss}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-slate-500">TRACES NT Export</span>
                    <span className="font-mono text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      {plot.xmlStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
