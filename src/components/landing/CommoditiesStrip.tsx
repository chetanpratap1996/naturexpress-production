export default function CommoditiesStrip() {
  const commodities = [
    'Coffee (Arabica & Robusta)',
    'Cocoa',
    'Soybean',
    'Timber & Wood Products',
    'Natural Rubber',
  ];

  const regions = ['Karnataka', 'Kerala', 'Tamil Nadu', 'Gujarat'];

  const standards = [
    'TRACES NT XML',
    'GeoJSON (WGS 84)',
    'ESA Sentinel-2',
    'EU 2023/1115',
  ];

  return (
    <section className="bg-slate-50 border-b border-slate-200 py-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
              Supported Commodities:
            </span>
            {commodities.map((item) => (
              <span
                key={item}
                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-700"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
              Standards:
            </span>
            {standards.map((std) => (
              <span
                key={std}
                className="px-2.5 py-1 rounded-md bg-slate-100 text-xs font-semibold text-slate-700"
              >
                {std}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-600">Key Origin Regions:</span>{' '}
            {regions.join(' · ')}
          </div>
          <div className="font-medium text-slate-600">
            Built in India for Global Supply Chains · Pratwi Solutions Pvt. Ltd.
          </div>
        </div>
      </div>
    </section>
  );
}
