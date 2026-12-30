import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { CURRENT_RULE_VERSION, EUDR_TARIC_RULE_CATALOG } from '@/lib/reExportRulesEngine';

export const metadata: Metadata = {
  title: 'Methodology, Rule Changelog & Sources — NatureXpress Re-Export Desk',
  description:
    'Transparent, versioned rule catalog, known limitations, API constraints, and regulatory source citations powering the NatureXpress EUDR Re-Export Desk.',
  alternates: { canonical: 'https://eudr.naturexpress.in/re-export/methodology' },
};

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <header className="border-b border-[#e5e4de] bg-[#f4f3ee]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/"><BrandLogo /></Link>
          <Link href="/re-export" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f4c3a] hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Desk
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#0f4c3a]">
            Rule Version: {CURRENT_RULE_VERSION}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight mt-2">
            Methodology, Limitations &amp; Changelog
          </h1>
          <p className="text-slate-600 mt-3 leading-relaxed">
            This page documents every deterministic rule, official source citation, and known limitation in NatureXpress Re-Export Desk so customs brokers, auditors, and researchers can independently verify outputs.
          </p>
        </div>

        <section className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3 text-sm text-slate-700">
          <h2 className="text-lg font-bold text-[#0d1411]">Honest Limitations</h2>
          <ul className="space-y-2 list-disc pl-5">
            <li><strong>Not legal advice or an EU service:</strong> Verify all TARIC document codes against live EU TARIC measures and a licensed Dutch/Belgian customs specialist before filing.</li>
            <li><strong>No cross-company TRACES verification claims:</strong> Retrieving another company’s statement via API is restricted; this tool validates reference format, flags duplicates, and enforces kilogram allocation math.</li>
            <li><strong>Exact arithmetic:</strong> All allocation checks use integer grams (`kg × 1000`) client-side and `NUMERIC(20,6)` with `SELECT ... FOR UPDATE` row locking in PostgreSQL.</li>
            <li><strong>Fail-closed rule design:</strong> When mandatory facts (Annex I status, customs procedure, lot role, or SME tier) are missing, the router returns <code className="font-mono">CANNOT_DECIDE</code> rather than guessing.</li>
          </ul>
        </section>

        <section className="bg-white border border-[#e5e4de] rounded-3xl p-6">
          <h2 className="text-lg font-bold text-[#0d1411] mb-4">Versioned Rule Catalog ({CURRENT_RULE_VERSION})</h2>
          <div className="space-y-3 text-xs">
            {EUDR_TARIC_RULE_CATALOG.map((r) => (
              <div key={r.ruleId} className="p-3.5 rounded-xl border border-[#e5e4de] bg-[#fafaf8] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-[#0f4c3a]">{r.ruleId} · {r.code}</span>
                  <p className="text-slate-700 mt-0.5">{r.scenario}</p>
                </div>
                <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#0f4c3a] font-semibold underline shrink-0">
                  {r.sourceLabel}
                </a>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#e5e4de] rounded-3xl p-6 text-sm">
          <h2 className="text-lg font-bold text-[#0d1411] mb-2">Changelog</h2>
          <p className="font-mono text-xs text-slate-600">
            <strong>2026-12-30 ({CURRENT_RULE_VERSION})</strong> — Initial public release aligned with Regulation (EU) 2025/2650 downstream simplification and TARIC codes C716, C717, Y188, Y196, C725, C720, C718. Awaiting external licensed Dutch customs specialist counter-signature prior to enterprise SLA release.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
