import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FileDown, MessageCircle, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { COMPETITOR_PROFILES } from '@/lib/benchmarkData';
import { buildWhatsAppUrl, SITE_URL } from '@/lib/intlConfig';

export const metadata: Metadata = {
  title: 'Open Dirty GPS Benchmark — Synthetic Indian Coffee Dataset v1.0',
  description:
    'Public synthetic Indian coffee EUDR geolocation dataset with 10 plots (2 controls, 3 auto-fixable Amber defects, 5 unfixable Red defects). Test any EUDR validator objectively.',
  alternates: { canonical: `${SITE_URL}/research/dirty-gps-test` },
};

const PLANTED_PLOTS = [
  { id: 'SYN-01', className: 'GREEN', label: 'Valid Smallholder Point (1.8 ha)', defect: 'Control — valid WGS 84 6-decimal Point in Kodagu' },
  { id: 'SYN-02', className: 'GREEN', label: 'Valid Estate Polygon (6.4 ha)', defect: 'Control — valid closed RFC 7946 Polygon' },
  { id: 'SYN-03', className: 'RED', label: 'Swapped Lat / Lon', defect: 'Coordinates inverted ([12.42, 75.74] instead of [75.74, 12.42])' },
  { id: 'SYN-04', className: 'RED', label: 'Point on > 4 ha Estate', defect: 'Single Point assigned to 7.5 ha plot (EUDR Art. 9 requires Polygon)' },
  { id: 'SYN-05', className: 'AMBER', label: 'Bow-Tie Self-Intersection', defect: 'Crossing edges — auto-healable via unkink' },
  { id: 'SYN-06', className: 'AMBER', label: 'Clockwise Unclosed Ring', defect: 'Wrong winding order & missing closing vertex — auto-healable' },
  { id: 'SYN-07', className: 'AMBER', label: 'Missing Area Property', defect: 'Point omits Area (TRACES NT silently assumes 4.0 ha)' },
  { id: 'SYN-08', className: 'RED', label: 'Duplicate Coord (Farmer A)', defect: 'Identical coordinates shared with SYN-09' },
  { id: 'SYN-09', className: 'RED', label: 'Duplicate Coord (Farmer B)', defect: 'Identical coordinates shared with SYN-08' },
  { id: 'SYN-10', className: 'RED', label: 'Low-Precision Decimal Point', defect: 'Only 2 decimals (~1.1 km error) — padding zeros does NOT fix accuracy' },
] as const;

export default function DirtyGpsTestPage() {
  const datasetJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'NatureXpress Indian Coffee Dirty GPS Benchmark v1.0 (Synthetic)',
    description:
      'Synthetic 10-plot Indian coffee GeoJSON & CSV dataset containing planted EUDR geolocation defects for objective validator testing.',
    url: `${SITE_URL}/research/dirty-gps-test`,
    datePublished: '2026-12-30',
    creator: { '@type': 'Organization', name: 'NatureXpress EUDR', url: SITE_URL },
    license: 'https://creativecommons.org/licenses/by/4.0/',
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'application/geo+json',
        contentUrl: `${SITE_URL}/research/indian-coffee-dirty-gps-v1.geojson`,
      },
      {
        '@type': 'DataDownload',
        encodingFormat: 'text/csv',
        contentUrl: `${SITE_URL}/research/indian-coffee-dirty-gps-v1.csv`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetJsonLd) }}
      />

      <header className="sticky top-0 z-40 border-b border-[#e5e4de] bg-[#f4f3ee]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/"><BrandLogo /></Link>
          <Link href="/research" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f4c3a] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Research Hub
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <section className="space-y-4 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Synthetic Dataset · CC BY 4.0 · v1.0 (Dec 30, 2026)
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-tight">
            The Open &ldquo;Dirty GPS&rdquo; Benchmark
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
            Anyone can claim their EUDR tool catches bad supplier files. Instead of marketing claims,
            here is a <strong>public, synthetic 10-plot Indian coffee dataset</strong> with documented planted
            defects. Run it through our free checker — or any competitor platform you evaluate.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/tools/geojson-fixer"
              className="inline-flex items-center gap-2 bg-[#0f4c3a] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-[#0b3a2c] transition"
            >
              Run Inside Free Fixer <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="/research/indian-coffee-dirty-gps-v1.geojson"
              download
              className="inline-flex items-center gap-2 bg-white border border-[#d6d5ce] px-4 py-3 rounded-xl text-sm font-semibold hover:border-[#0f4c3a] transition"
            >
              <FileDown className="w-4 h-4" /> Download .geojson
            </a>
            <a
              href="/research/indian-coffee-dirty-gps-v1.csv"
              download
              className="inline-flex items-center gap-2 bg-white border border-[#d6d5ce] px-4 py-3 rounded-xl text-sm font-semibold hover:border-[#0f4c3a] transition"
            >
              <FileDown className="w-4 h-4" /> Download .csv
            </a>
          </div>
        </section>

        {/* Planted Defects Table */}
        <section className="bg-white border border-[#e5e4de] rounded-3xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#efeee8]">
            <h2 className="text-xl font-extrabold font-display">Planted Defect Specification (10 Synthetic Plots)</h2>
            <p className="text-xs text-slate-500 mt-1">
              Synthetic coordinates around Kodagu / Wayanad / Chikkamagaluru. No real farmer records are included.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#fafaf8] border-b border-[#efeee8] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Plot ID</th>
                  <th className="px-6 py-3">Expected Class</th>
                  <th className="px-6 py-3">Scenario</th>
                  <th className="px-6 py-3">Planted Defect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeee8]">
                {PLANTED_PLOTS.map((p) => (
                  <tr key={p.id}>
                    <td className="px-6 py-3.5 font-mono font-bold text-xs">{p.id}</td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          p.className === 'GREEN'
                            ? 'bg-[#eaf2ee] text-[#0f4c3a]'
                            : p.className === 'AMBER'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {p.className}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-[#0d1411]">{p.label}</td>
                    <td className="px-6 py-3.5 text-slate-600 text-xs sm:text-sm">{p.defect}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Honest Competitive Landscape & Right of Reply */}
        <section className="bg-white border border-[#e5e4de] rounded-3xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#efeee8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold font-display">
                Competitive Comparison &amp; Vendor Right-of-Reply
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                We never fabricate test scores for platforms we have not independently run. Vendors may submit verified runs anytime.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(
                'Hi NatureXpress, I represent an EUDR platform or consultancy and would like to submit a factual correction / verified Dirty GPS Benchmark run.',
                'dirty_gps_right_of_reply'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-3.5 py-2 rounded-lg hover:bg-[#dcebe3] transition shrink-0"
            >
              <MessageCircle className="w-4 h-4" /> Submit Vendor Fact-Check
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#fafaf8] border-b border-[#efeee8] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Platform</th>
                  <th className="px-5 py-3">Best Fit Segment</th>
                  <th className="px-5 py-3">Verified Strength</th>
                  <th className="px-5 py-3">Known Limitation</th>
                  <th className="px-5 py-3">Dirty GPS Test</th>
                  <th className="px-5 py-3">Pricing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeee8]">
                {COMPETITOR_PROFILES.map((c) => (
                  <tr key={c.name} className={c.name === 'NatureXpress' ? 'bg-[#f4f9f6]' : ''}>
                    <td className="px-5 py-3.5 font-bold whitespace-nowrap">{c.name}</td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{c.segment}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 max-w-xs">{c.verifiedStrength}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs">{c.knownLimitation}</td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-600">{c.dirtyGpsStatus}</td>
                    <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap">{c.pricingTransparency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
