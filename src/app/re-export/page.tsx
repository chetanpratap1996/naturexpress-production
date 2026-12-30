import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Lock, ShieldCheck, Globe2 } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import ReExportWorkbench from '@/components/reexport/ReExportWorkbench';
import { EUDR_TARIC_RULE_CATALOG } from '@/lib/reExportRulesEngine';

const PAGE_URL = 'https://eudr.naturexpress.in/re-export';

export const metadata: Metadata = {
  title: 'EUDR Re-Export Desk — TARIC Customs Code Router & Lot Allocation Ledger',
  description:
    'Free EUDR tool for Dutch & Belgian coffee, cocoa, rubber, and timber traders. Determine C716 vs Y188 vs Y196 vs C718 in 30 seconds, split 1 master lot into 12+ downstream shipments with zero over-allocation, and export zero-leak Broker Sheet PDFs.',
  keywords: [
    'EUDR re-export compliance Netherlands Rotterdam',
    'EUDR Y188 vs Y196',
    'EUDR C716 C717 C718 customs code',
    'EUDR lot allocation ledger coffee cocoa',
    'EUDR downstream operator trader obligations',
    'EUDR Antwerp Belgium re-export software',
    'EUDR DDS reference tracking',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    title: 'EUDR Re-Export Desk — Customs Code Router & Allocation Ledger',
    description:
      'Know the TARIC code (C716 / Y188 / Y196 / C718), block ghost-tonnage over-allocation, and export zero-leak Broker Sheets in 30 seconds.',
  },
};

const FAQS = [
  {
    q: 'Do downstream traders in the Netherlands or Belgium need to file a new EUDR DDS when re-exporting?',
    a: 'Generally no. Under amended EUDR rules (Regulation (EU) 2025/2650), only the operator placing Annex I goods on the EU market for the first time submits a DDS. Qualifying downstream exports declare document code Y188 (SME) or Y196 (non-SME) without submitting a new DDS reference number. Always confirm against live TARIC measures and your customs broker.',
  },
  {
    q: 'What is the difference between Y188 and Y196 under EUDR?',
    a: 'Both codes apply to qualifying downstream operators or traders exporting Annex I goods already covered by an upstream DDS. Y188 is for SME (micro/small) entities, while Y196 is for medium and large (non-SME) entities.',
  },
  {
    q: 'Can this tool verify another company’s TRACES NT DDS reference automatically?',
    a: 'No. Retrieving another firm’s statement by reference and verification number is restricted in the public operator API. NatureXpress validates reference format (YYCC + alphanumeric), flags duplicates, masks verification tokens, and enforces exact kilogram allocation math inside your ledger.',
  },
  {
    q: 'Why does a lot allocation ledger matter if intra-EU sales don’t need an export declaration?',
    a: 'A massive share of Rotterdam green coffee imports moves intra-EU (for example, ~59,000 t to Germany in 2024). Even without a customs export declaration, traders need accurate supplier/buyer records, quantities, and applicable reference associations for 5 years — and protection against accidental over-allocation.',
  },
];

export default function ReExportPage() {
  const jsonLdWebApp = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'NatureXpress EUDR Re-Export Desk',
    url: PAGE_URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any (Web Browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  };

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebApp) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdFaq) }} />

      <header className="sticky top-0 z-50 bg-[#f4f3ee]/90 backdrop-blur-md border-b border-[#e5e4de]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
            <Link href="/re-export/y188-vs-y196" className="hover:text-[#0f4c3a]">Y188 vs Y196</Link>
            <Link href="/re-export/netherlands" className="hover:text-[#0f4c3a]">Netherlands</Link>
            <Link href="/re-export/belgium" className="hover:text-[#0f4c3a]">Belgium</Link>
            <Link href="/re-export/methodology" className="hover:text-[#0f4c3a]">Methodology</Link>
            <Link href="/check" className="hover:text-[#0f4c3a]">Plot Validator</Link>
          </nav>
          <Link
            href="/signup?from=reexport"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d1411] text-white text-sm font-semibold hover:bg-slate-800 transition"
          >
            Save Workspace <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <section className="max-w-3xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#d4d3cb] text-[#0d1411] text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0f4c3a]" />
            Built for Rotterdam &amp; Antwerp Trading Desks
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-[1.07]">
            Know the customs code. Control every kilogram.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 mt-4 leading-relaxed">
            Route every shipment between <strong>C716, C717, Y188, Y196, C725, C720, and C718</strong> in 30 seconds — and split one master import lot across 12+ downstream EU sales or re-exports with exact kilogram reconciliation and zero-leak Broker Sheet PDFs.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0f4c3a]" /> Zero login · Browser-local ledger
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-[#0f4c3a]" /> EN / NL / FR desk labels
            </span>
          </div>
        </section>

        <ReExportWorkbench />

        {/* TARIC Reference Matrix */}
        <section className="mt-16 pt-12 border-t border-[#d4d3cb]">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight mb-2">
            EUDR TARIC Document Code Matrix
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            Every decision in the router maps to a versioned rule below. Confirm every declaration against live EU TARIC measures and your customs broker.
          </p>
          <div className="overflow-x-auto bg-white rounded-3xl border border-[#e5e4de]">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#fafaf8] border-b border-[#e5e4de] text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Scenario</th>
                  <th className="py-3 px-4">Reference Required</th>
                  <th className="py-3 px-4">Effective</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e4de]">
                {EUDR_TARIC_RULE_CATALOG.map((r) => (
                  <tr key={r.ruleId}>
                    <td className="py-3 px-4 font-mono font-bold text-[#0f4c3a] whitespace-nowrap">{r.code}</td>
                    <td className="py-3 px-4 text-slate-700">{r.scenario}</td>
                    <td className="py-3 px-4 text-slate-600">{r.referenceNeeded}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">{r.effectiveDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-14">
          <h2 className="text-2xl font-extrabold font-display tracking-tight mb-5">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((f) => (
              <article key={f.q} className="bg-white border border-[#e5e4de] rounded-2xl p-5">
                <h3 className="text-sm font-bold text-[#0d1411]">{f.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">{f.a}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-10 bg-white border border-[#e5e4de] rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <span className="font-semibold text-slate-700">
            Need managed India-origin supplier cleanup for your EU trading desk?
          </span>
          <Link href="/pricing?region=eu" className="inline-flex items-center gap-1.5 font-bold text-[#0f4c3a] hover:underline">
            View EU Importer Pricing (EUR) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
