import {
  Satellite,
  Map,
  FileCheck2,
  ShieldAlert,
  BarChart3,
  Upload,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Satellite,
    title: 'Satellite Risk Detection',
    desc: 'ESA Sentinel-2 monitoring verifies zero deforestation per GPS coordinate or polygon against the December 31, 2020 legal cutoff.',
  },
  {
    icon: Map,
    title: 'Farm-to-Shipment Traceability',
    desc: 'Link smallholder plots and estates directly to export containers. Validate WGS 84 geometry and maintain structured supplier records.',
  },
  {
    icon: FileCheck2,
    title: 'Auto DDS & TRACES NT XML',
    desc: 'Generate Due Diligence Statements and export TRACES NT-ready XML and GeoJSON packages without manual XML formatting.',
  },
  {
    icon: ShieldAlert,
    title: 'Pre-Submission Risk Engine',
    desc: 'Automated compliance checks flag missing polygons, overlapping plots, or deforestation alerts before you submit to EU customs.',
  },
  {
    icon: BarChart3,
    title: 'Audit-Ready Analytics',
    desc: 'Track shipment readiness, farmer verification percentages, and parcel-level risk status across all EU destinations in one view.',
  },
  {
    icon: Upload,
    title: 'Bulk CSV & Supplier Magic Links',
    desc: 'Import hundreds of farmer records at once via CSV/Excel, or collect live GPS coordinates from field teams via mobile magic links.',
  },
];

export default function FeaturesGrid() {
  return (
    <section className="bg-slate-50 py-16 sm:py-24 border-b border-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700 mb-3">
            Platform Capabilities
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            One compliance workspace. Farm to EU customs.
          </h2>
          <p className="text-base text-slate-600">
            Engineered for Indian coffee, cocoa, soy, timber, and rubber exporters selling
            into the European Union.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feature) => {
            const FeatureIcon = feature.icon;
            return (
              <div
                key={feature.title}
                className="bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-300 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 mb-4">
                  <FeatureIcon className="w-5 h-5" />
                </div>
                <h3 className="font-[family-name:var(--font-outfit)] text-base font-bold text-slate-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
