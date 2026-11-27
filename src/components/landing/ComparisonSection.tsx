import { Check, Minus } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    dimension: 'Farmer GPS Collection',
    manual: 'Scattered WhatsApp messages, paper registers, and missing coordinates across 200+ smallholders.',
    naturexpress: 'Bulk CSV/Excel import or Supplier Magic Links for mobile GPS capture without app installs.',
  },
  {
    dimension: 'Article 9 Geometry Validation',
    manual: 'Manual Excel checks prone to unclosed polygons, wrong projections, or missing ≥4 ha boundaries.',
    naturexpress: 'Automated WGS 84 validation enforcing <4 ha point vs ≥4 ha closed polygon rules before filing.',
  },
  {
    dimension: 'Deforestation Screening',
    manual: 'External consultants taking 2–4 weeks or skipping parcel-level Dec 31, 2020 verification.',
    naturexpress: 'Automated ESA Sentinel-2 (10m) baseline checks per plot with flagged-parcel isolation.',
  },
  {
    dimension: 'TRACES NT XML Generation',
    manual: 'Error-prone manual data entry or Word/PDF documents rejected by EU importers.',
    naturexpress: 'One-click TRACES NT-ready XML and GeoJSON export formatted to EU 2023/1115 schemas.',
  },
  {
    dimension: 'EU Buyer Audit Evidence',
    manual: 'Ad-hoc email attachments with no timestamped verification trail.',
    naturexpress: 'Shareable Compliance Passport with QR verification, satellite timestamps, and 5-year archive.',
  },
  {
    dimension: 'Cost & Turnaround',
    manual: 'High recurring consultant retainers and multi-week delays per export container.',
    naturexpress: 'Self-serve workflow—free for up to 3 shipments, transparent flat monthly/annual plans.',
  },
];

export default function ComparisonSection() {
  return (
    <section id="platform" className="bg-slate-50 py-16 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700 mb-3">
            Why NatureXpress
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Built to replace manual spreadsheets and slow consultant cycles
          </h2>
          <p className="text-base text-slate-600">
            EU importers and customs portals require structured, verifiable geolocation data—not
            static spreadsheets.
          </p>
        </div>

        {/* Desktop & Tablet Enterprise Comparison Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="hidden md:grid md:grid-cols-12 bg-slate-50 border-b border-slate-200 px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
            <div className="col-span-3">Compliance Stage</div>
            <div className="col-span-4">Manual / Consultant Process</div>
            <div className="col-span-5 text-blue-800">NatureXpress EUDR Platform</div>
          </div>

          <div className="divide-y divide-slate-200">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.dimension}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 px-5 sm:px-6 py-5 items-start"
              >
                <div className="md:col-span-3 font-[family-name:var(--font-outfit)] text-sm font-bold text-slate-900">
                  {row.dimension}
                </div>
                <div className="md:col-span-4 flex items-start gap-2.5 text-sm text-slate-500 leading-relaxed">
                  <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{row.manual}</span>
                </div>
                <div className="md:col-span-5 flex items-start gap-2.5 text-sm text-slate-800 font-medium leading-relaxed">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{row.naturexpress}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
