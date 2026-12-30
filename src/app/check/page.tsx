import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, CheckCircle2, ArrowRight, Globe2, Lock } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import PreCheckWorkbench from '@/components/check/PreCheckWorkbench';

const PAGE_URL = 'https://eudr.naturexpress.in/check';

export const metadata: Metadata = {
  title: 'Free EUDR Polygon Validator & Readiness Score Checker (No Login)',
  description:
    'Validate 1–5 GPS pins, messy CSV/Excel files, GeoJSON, KML, GPX, or Shapefiles for EU TRACES NT compliance. Instant EUDR Readiness Score, 6-decimal precision check, self-intersection auto-fix, Dec 2020 forest-cover flag, and PDF report export. 100% free, zero login.',
  keywords: [
    'EUDR polygon validator',
    'free EUDR GeoJSON checker',
    'validate EUDR polygons online',
    'EU TRACES NT GeoJSON validator',
    'EUDR 6 decimal precision checker',
    'EUDR self-intersection fixer',
    'EUDR readiness score',
    'December 2020 deforestation check free',
    'EUDR CSV to GeoJSON converter',
    'EUDR compliance checker India coffee',
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    title: 'Free EUDR Polygon Validator & Readiness Score Checker',
    description:
      'Drop 1–5 GPS pins or a messy CSV/GeoJSON to get an instant EUDR Readiness Score, polygon error report, Dec 2020 forest-cover flag, and PDF export — no login required.',
    images: [
      {
        url: 'https://eudr.naturexpress.in/images/og-image.png',
        width: 1200,
        height: 630,
        alt: 'NatureXpress Free EUDR Polygon Validator & Readiness Checker',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free EUDR Polygon Validator (No Login) — NatureXpress',
    description:
      'Instant EUDR Readiness Score, self-intersection auto-fix, 6-decimal precision check, Dec 2020 forest-cover flag, and PDF export.',
  },
};

const FAQS = [
  {
    q: 'How do I validate EUDR polygons before uploading to EU TRACES NT?',
    a: 'Drop your GeoJSON, KML, GPX, Shapefile (.zip), or messy CSV into the free checker at eudr.naturexpress.in/check. It runs RFC 7946 and TRACES NT V4 checks directly in your browser — catching self-intersecting bow-tie polygons, open rings, internal holes, swapped latitude/longitude coordinates, missing 6-decimal precision, and plots over 4 hectares missing a polygon boundary.',
  },
  {
    q: 'Why does EU TRACES NT require at least 6 decimal places for GPS coordinates?',
    a: 'Six decimal digits in WGS 84 (EPSG:4326) define a coordinate grid of roughly 11 centimeters at the equator. Important distinction: adding trailing zeros to a rough reading passes a format check, but does NOT prove real GPS measurement accuracy — re-capture imprecise points in the field.',
  },
  {
    q: 'What is the EUDR 4-hectare polygon rule?',
    a: 'Under EUDR Article 9 and Article 2(28), plots larger than 4 hectares must be submitted as a closed Polygon or MultiPolygon (except cattle establishments, which use geolocation points). Smaller plots may use a single GPS Point — however, omitting the Area property causes TRACES NT to silently assume 4.0 hectares.',
  },
  {
    q: 'When does EUDR apply?',
    a: 'Under the current European Commission timeline for Regulation (EU) 2023/1115, obligations apply from 30 December 2026 for large and medium-sized operators and traders, and from 30 June 2027 for most micro and small enterprises.',
  },
  {
    q: 'How do I fix a self-intersecting ("bow-tie") polygon for EUDR?',
    a: 'Self-intersections occur when two non-adjacent boundary edges cross each other, making it impossible to distinguish the inside from the outside of the farm. Click "1-Click Auto-Heal" in the tool above to automatically unkink crossing edges into valid closed Polygon/MultiPolygon rings ready for TRACES NT.',
  },
  {
    q: 'Does this free tool check the December 31, 2020 deforestation cutoff?',
    a: 'Yes. Clicking "Screen Dec 2020 Forest Cover" checks your coordinates against protected biosphere reserve (WDPA) boundaries and, when live Sentinel-2/1 satellite tokens are active, compares vegetation signals against the 2020 baseline. For certified audit dossiers with Sentinel-1 SAR radar cloud-penetration proof, you can create a free NatureXpress account.',
  },
  {
    q: 'Is my farm geolocation data kept private?',
    a: 'Yes. All CSV/GeoJSON parsing, geometry validation, auto-healing, and PDF report generation run 100% locally inside your browser. Coordinates are only sent to our rate-limited screening endpoint if you explicitly click "Screen Dec 2020 Forest Cover".',
  },
];

const RULES_MATRIX = [
  { rule: 'Coordinate System (CRS)', requirement: 'WGS 84 (EPSG:4326), strictly [longitude, latitude] order', error: 'Swapped lat/lng or UTM meters place plots in the wrong continent' },
  { rule: 'Coordinate Precision', requirement: 'Minimum 6 decimal digits (~0.11 m grid spacing, not accuracy proof)', error: 'Padding trailing zeros hides rough readings; >16 decimals rejected' },
  { rule: 'Plot Size Threshold', requirement: '> 4 ha MUST be Polygon/MultiPolygon (cattle establishments exempt)', error: 'TRACES NT rejects crop/wood Points where Area > 4 ha' },
  { rule: 'Point Area Property', requirement: 'Include numeric Area (in hectares) for Points', error: 'Omitting Area causes TRACES NT to default to 4.0 ha' },
  { rule: 'Polygon Topology', requirement: 'Closed ring (first === last), no self-intersections, no holes', error: 'Bow-tie crossings, open rings, and doughnut holes fail upload' },
  { rule: 'Payload Ceiling', requirement: 'FeatureCollection ≤ 25 MB and ≤ ~1,000,000 vertices', error: 'Oversized files must be simplified or split into multiple DDS' },
  { rule: 'Deforestation Cutoff', requirement: 'Zero deforestation or degradation after December 31, 2020', error: 'A valid geometry alone cannot certify deforestation-free status' },
];

export default function FreeEudrCheckPage() {
  const jsonLdWebApp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'NatureXpress Free EUDR Polygon Validator & Readiness Checker',
    url: PAGE_URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (Web Browser)',
    browserRequirements: 'Requires JavaScript',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Validate 1–5 GPS pins, messy CSV/Excel, GeoJSON, KML, GPX, and Shapefile (.zip)',
      'Instant EUDR Readiness Score (0–100) and letter grade',
      '6-decimal coordinate precision checker',
      'Self-intersecting bow-tie polygon detector and 1-click auto-unkink',
      'Swapped latitude/longitude and Indian land unit (acres/cents/gunthas) auto-conversion',
      'Dec 31, 2020 forest-cover and WDPA protected reserve screening',
      'Downloadable TRACES NT-ready GeoJSON and branded PDF audit report',
    ],
    provider: {
      '@type': 'Organization',
      name: 'NatureXpress (Pratwi Solutions Pvt. Ltd.)',
      url: 'https://eudr.naturexpress.in',
    },
  };

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  const jsonLdHowTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to Validate EUDR Polygons for EU TRACES NT',
    description: 'Check farm GPS coordinates and polygons for EUDR compliance errors and export a clean GeoJSON and PDF readiness report in under 60 seconds.',
    step: [
      {
        '@type': 'HowToStep',
        name: 'Drop GPS pins or upload your plot file',
        text: 'Add 1–5 GPS coordinates manually, click on the satellite map, paste messy CSV/Excel rows, or upload a .geojson, .kml, .gpx, or Shapefile .zip.',
      },
      {
        '@type': 'HowToStep',
        name: 'Review your EUDR Readiness Score and error report',
        text: 'Inspect the 0–100 readiness score covering geometry topology, 6-decimal coordinate precision, EUDR Article 9 rules, and Dec 2020 forest-cover flags.',
      },
      {
        '@type': 'HowToStep',
        name: 'Auto-heal errors and screen Dec 2020 forest cover',
        text: 'Click "1-Click Auto-Heal" to repair self-intersections, open rings, swapped coordinates, and holes, then click "Screen Dec 2020 Forest Cover" for WDPA and satellite screening.',
      },
      {
        '@type': 'HowToStep',
        name: 'Export TRACES-ready GeoJSON or PDF Report',
        text: 'Download your clean RFC 7946 GeoJSON file for EU TRACES NT upload or export a client-ready PDF Readiness Report to share with buyers, FPOs, or consultants.',
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f7f7f4] text-[#0d1411]">
      {/* Structured Data for Google & AI Search Engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebApp) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdHowTo) }}
      />

      {/* Minimal High-Trust Public Header */}
      <header className="sticky top-0 z-50 bg-[#f7f7f4]/90 backdrop-blur-md border-b border-[#e5e4de]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#rules" className="hover:text-[#0f4c3a] transition">TRACES Rules</a>
            <a href="#faq" className="hover:text-[#0f4c3a] transition">FAQ</a>
            <Link href="/re-export" className="hover:text-[#0f4c3a] transition font-semibold text-[#0f4c3a]">Re-Export Desk</Link>
            <Link href="/tools/geojson-fixer" className="hover:text-[#0f4c3a] transition">Batch Fixer</Link>
            <Link href="/pricing" className="hover:text-[#0f4c3a] transition">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-[#0f4c3a] transition"
            >
              Sign in
            </Link>
            <Link
              href="/signup?from=precheck"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f4c3a] text-white text-sm font-semibold hover:bg-[#0b3b2d] transition"
            >
              Free Account <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {/* Hero */}
        <section className="max-w-3xl mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eaf2ee] border border-[#b3d1c2] text-[#0f4c3a] text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            Free EUDR Pre-Check · No Login Required
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-[#0d1411] leading-[1.08]">
            Instant EUDR Polygon Validator &amp; Readiness Score
          </h1>
          <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
            Drop <strong>1–5 GPS pins</strong>, paste a <strong>messy CSV/Excel sheet</strong>, or upload a{' '}
            <strong>GeoJSON / KML / Shapefile</strong>. Get an instant EU TRACES NT Readiness Score, self-intersection
            &amp; 6-decimal precision report, Dec 2020 forest-cover screening, and a shareable PDF export.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0f4c3a]" /> Browser-local privacy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0f4c3a]" /> 1-click auto-unkink &amp; heal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-[#0f4c3a]" /> Built for EU (2023/1115) &amp; TRACES NT V4
            </span>
          </div>
        </section>

        {/* Interactive Tool */}
        <PreCheckWorkbench />

        {/* Crawlable Authoritative Reference Content (SEO + AI Citation Magnet) */}
        <section id="rules" className="mt-16 pt-12 border-t border-[#e5e4de]">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
              Technical Reference
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight mt-1">
              EU TRACES NT Geolocation Validation Rules
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Every rule checked by this free validator maps directly to official European Commission TRACES NT V4 and
              EUDR Article 9 geolocation requirements.
            </p>
          </div>

          <div className="overflow-x-auto bg-white rounded-3xl border border-[#e5e4de]">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-[#fafaf8] border-b border-[#e5e4de] text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-5">Rule</th>
                  <th className="py-3.5 px-5">EU TRACES NT Requirement</th>
                  <th className="py-3.5 px-5">Why Files Get Rejected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e4de]">
                {RULES_MATRIX.map((row) => (
                  <tr key={row.rule} className="hover:bg-[#fafaf8]/70">
                    <td className="py-3.5 px-5 font-bold text-[#0d1411] whitespace-nowrap">{row.rule}</td>
                    <td className="py-3.5 px-5 text-slate-700">{row.requirement}</td>
                    <td className="py-3.5 px-5 text-slate-500">{row.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ Section (matches JSON-LD FAQPage verbatim) */}
        <section id="faq" className="mt-16">
          <div className="max-w-3xl mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
              Frequently Asked Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight mt-1">
              How to Validate EUDR Polygons &amp; Fix Common Errors
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <article
                key={item.q}
                className="bg-white border border-[#e5e4de] rounded-2xl p-5 sm:p-6"
              >
                <h3 className="text-sm sm:text-base font-bold text-[#0d1411] leading-snug">
                  {item.q}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
                  {item.a}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
