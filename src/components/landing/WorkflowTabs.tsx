'use client';

import { useState } from 'react';
import {
  UploadCloud,
  MapPinned,
  Satellite,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  QrCode,
} from 'lucide-react';

const WORKFLOW_TABS = [
  {
    id: 'gps',
    step: '01',
    title: 'Farmer GPS & Polygon Validation',
    summary:
      'Import smallholder coordinates via CSV/Excel or collect them directly from field teams using Supplier Magic Links. Every plot is checked against EUDR Article 9 rules (<4 ha point vs ≥4 ha closed polygon).',
    badge: 'WGS 84 Topology Check',
    rows: [
      { id: 'FRM-1042', name: 'R. Gowda · Chikmagalur', area: '3.2 ha (Point)', status: 'Valid WGS 84', tone: 'emerald' },
      { id: 'FRM-1043', name: 'K. Nair · Wayanad', area: '5.4 ha (Polygon)', status: 'Closed Ring OK', tone: 'emerald' },
      { id: 'FRM-1044', name: 'M. Shetty · Kodagu', area: '4.8 ha (Point)', status: 'Needs Polygon (≥4 ha)', tone: 'amber' },
    ],
  },
  {
    id: 'satellite',
    step: '02',
    title: 'Sentinel-2 Dec 2020 Screening',
    summary:
      'Each validated farm plot is screened against ESA Copernicus Sentinel-2 imagery and global forest baselines to verify zero deforestation after December 31, 2020. Flagged plots can be isolated before filing.',
    badge: '10m Resolution Baseline',
    rows: [
      { id: 'PLT-218', name: 'Kodagu Estate Block B', area: '0.00% loss', status: 'Cleared · Low Risk', tone: 'emerald' },
      { id: 'PLT-219', name: 'Hassan Arabica Lot 4', area: '0.00% loss', status: 'Cleared · Low Risk', tone: 'emerald' },
      { id: 'PLT-220', name: 'Buffer Zone Plot 9', area: 'Forest overlap', status: 'Excluded from Batch', tone: 'amber' },
    ],
  },
  {
    id: 'traces',
    step: '03',
    title: 'TRACES NT XML & Buyer Passport',
    summary:
      'Generate EU TRACES NT-ready XML and GeoJSON in one click, alongside a shareable EU Buyer Compliance Certificate with QR verification and a 5-year audit archive.',
    badge: 'EU 2023/1115 Ready',
    rows: [
      { id: 'SHP-2026-041', name: 'Hamburg, DE · 180 farms', area: '24.5 MT Coffee', status: 'XML Exported', tone: 'emerald' },
      { id: 'SHP-2026-039', name: 'Rotterdam, NL · 95 farms', area: '18.0 MT Coffee', status: 'Passport Shared', tone: 'emerald' },
      { id: 'SHP-2026-038', name: 'Antwerp, BE · 220 farms', area: '36.0 MT Coffee', status: 'Archived (5 yrs)', tone: 'blue' },
    ],
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Upload Farmer Data',
    desc: 'Import GPS coordinates via CSV/Excel or send a Supplier Magic Link to field teams. Coordinate formats are validated immediately.',
    icon: UploadCloud,
  },
  {
    num: '02',
    title: 'Validate Polygons',
    desc: 'Automatic checks ensure plots under 4 ha have valid GPS points and plots 4 ha or larger have closed, non-intersecting polygons.',
    icon: MapPinned,
  },
  {
    num: '03',
    title: 'Screen Deforestation',
    desc: 'Every plot is checked against Sentinel-2 imagery at the Dec 31, 2020 cutoff. Any flagged parcel is isolated before submission.',
    icon: Satellite,
  },
  {
    num: '04',
    title: 'Export DDS & Share',
    desc: 'Download TRACES NT-ready XML and share a QR-verified Compliance Passport with your European importer.',
    icon: FileCode2,
  },
];

export default function WorkflowTabs() {
  const [activeTab, setActiveTab] = useState(0);
  const current = WORKFLOW_TABS[activeTab];

  return (
    <section id="how-it-works" className="bg-white py-16 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700 mb-3">
            Platform Workflow
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            From farm coordinates to EU customs submission in one workflow
          </h2>
          <p className="text-base text-slate-600">
            Inspect each stage of the compliance pipeline—from raw smallholder GPS data to
            TRACES NT XML and buyer-ready audit evidence.
          </p>
        </div>

        {/* Interactive 3-Tab Product Showcase */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 mb-16">
          {/* Tab Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6" role="tablist" aria-label="Platform workflow stages">
            {WORKFLOW_TABS.map((tab, idx) => {
              const isSelected = activeTab === idx;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(idx)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-white border-blue-700 shadow-xs'
                      : 'bg-white/60 border-slate-200 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-bold tracking-wider ${
                        isSelected ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      STAGE {tab.step}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {tab.badge}
                    </span>
                  </div>
                  <div className="font-[family-name:var(--font-outfit)] text-sm sm:text-base font-bold text-slate-900">
                    {tab.title}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Tab Content Panel */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            {/* Browser Bar */}
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              </div>
              <div className="px-3 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-mono text-slate-500">
                eudr.naturexpress.in/dashboard
              </div>
              <span className="text-[11px] font-semibold text-emerald-700 hidden sm:inline">
                {current.badge}
              </span>
            </div>

            <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="inline-block px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold">
                  Step {current.step}
                </span>
                <h3 className="font-[family-name:var(--font-outfit)] text-xl font-bold text-slate-900">
                  {current.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {current.summary}
                </p>
                {activeTab === 2 && (
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg">
                    <QrCode className="w-4 h-4 text-blue-700 shrink-0" />
                    Includes shareable EU Buyer Passport link &amp; QR code
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span>Record / Batch</span>
                    <span>Validation Result</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {current.rows.map((row) => (
                      <div
                        key={row.id}
                        className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-semibold text-slate-500 mr-2">
                            {row.id}
                          </span>
                          <span className="font-semibold text-slate-900">{row.name}</span>
                          <span className="text-slate-500 ml-2 hidden sm:inline">
                            · {row.area}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            row.tone === 'emerald'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : row.tone === 'amber'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {row.tone === 'amber' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step Enterprise Process Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.num}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800">
                    <StepIcon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-400">
                    {step.num}
                  </span>
                </div>
                <h3 className="font-[family-name:var(--font-outfit)] text-base font-bold text-slate-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
