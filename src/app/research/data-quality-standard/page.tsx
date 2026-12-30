import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { SITE_URL } from '@/lib/intlConfig';

export const metadata: Metadata = {
  title: 'Indian Coffee Supplier Data Quality Standard v1.0 (EUDR)',
  description:
    'Open engineering specification defining coordinate validity, geometry rules, identity linkage, evidence provenance, and honest separation from legal compliance.',
  alternates: { canonical: `${SITE_URL}/research/data-quality-standard` },
};

const DIMENSIONS = [
  {
    code: 'D1',
    title: 'Coordinate Format Validity',
    checks: [
      'WGS 84 (EPSG:4326) numeric ranges: latitude [-90, 90], longitude [-180, 180].',
      'Axis-order sanity check: detects swapped lat/lon placing Indian estates outside the expected region.',
      'Decimal precision check: flags < 5 decimals (~1.1 m–1.1 km uncertainty). Padding trailing zeros MUST NOT mark a plot as accurate.',
    ],
  },
  {
    code: 'D2',
    title: 'Geometry Validity (EUDR Art. 9)',
    checks: [
      'Plots > 4 hectares MUST use Polygon or MultiPolygon (single Point flagged RED).',
      'Closed outer rings (first vertex equals last vertex) in RFC 7946 counter-clockwise winding order.',
      'Zero self-intersections (bow-tie polygons unkinked transparently with full audit log).',
      'Explicit Area property included on Point records so TRACES NT does not silently default to 4.0 ha.',
    ],
  },
  {
    code: 'D3',
    title: 'Identity & Duplicate Integrity',
    checks: [
      'Unique producer/plot identifier linked to each geometry.',
      'Duplicate coordinate detection across distinct farmer IDs (flagged RED until confirmed).',
      'Harvest period and commodity HS code recorded alongside plot reference.',
    ],
  },
  {
    code: 'D4',
    title: 'Evidence Provenance & Change Log',
    checks: [
      'Original raw value retained alongside any structural auto-heal transformation.',
      'Timestamp, rule code, and reviewer/source recorded for every modification.',
      'Synthetic demo records explicitly watermarked as non-certificate previews.',
    ],
  },
  {
    code: 'D5',
    title: 'Regulatory & Deforestation Assessment',
    checks: [
      'Strictly separated from D1–D4 technical checks.',
      'MUST display "Not assessed" unless actual satellite (Sentinel-2 / Sentinel-1 SAR) or legal-origin evaluation has been executed.',
      'Low-risk country classification (e.g., India) does NOT remove the obligation to collect plot geolocation.',
    ],
  },
];

export default function DataQualityStandardPage() {
  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <header className="sticky top-0 z-40 border-b border-[#e5e4de] bg-[#f4f3ee]/92 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/"><BrandLogo /></Link>
          <Link href="/research" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4c3a] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Research Hub
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Open Specification · v1.0 · Dec 30, 2026
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
            NatureXpress Indian Coffee Supplier Data Quality Standard v1.0
          </h1>
          <p className="text-slate-600 leading-relaxed">
            A practical, vendor-neutral checklist for European coffee importers, Indian exporters,
            cooperatives, and developers preparing smallholder supply-chain records for EUDR due diligence.
          </p>
        </div>

        <div className="space-y-5">
          {DIMENSIONS.map((d) => (
            <section
              key={d.code}
              className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold bg-[#0d1411] text-white px-2.5 py-1 rounded-md">
                  {d.code}
                </span>
                <h2 className="text-lg font-extrabold text-[#0d1411]">{d.title}</h2>
              </div>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {d.checks.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="bg-[#0f4c3a] text-white rounded-3xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold font-display">Test a file against v1.0 right now</h2>
            <p className="text-emerald-100 text-sm mt-1">
              Runs locally in your browser. Zero signup. Includes a 10-plot synthetic Dirty GPS sample.
            </p>
          </div>
          <Link
            href="/tools/geojson-fixer"
            className="inline-flex items-center gap-2 bg-white text-[#0d1411] px-5 py-3 rounded-xl text-sm font-bold hover:bg-[#f4f3ee] transition shrink-0"
          >
            Open Checker <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
