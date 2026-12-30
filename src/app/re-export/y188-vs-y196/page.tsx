import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'EUDR Y188 vs Y196 — Downstream Export Customs Codes Explained',
  description:
    'Exact comparison of TARIC document codes Y188 (SME) and Y196 (non-SME) for downstream operators and traders exporting EUDR Annex I goods from the EU.',
  alternates: { canonical: 'https://eudr.naturexpress.in/re-export/y188-vs-y196' },
};

export default function Y188VsY196Page() {
  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <header className="border-b border-[#e5e4de] bg-[#f4f3ee]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/"><BrandLogo /></Link>
          <Link href="/re-export" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f4c3a] hover:underline">
            <ArrowLeft className="w-4 h-4" /> Open Re-Export Desk
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">TARIC Reference Guide</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight mt-2">
            EUDR Y188 vs Y196: Which Export Code Applies?
          </h1>
          <p className="text-slate-600 mt-3 leading-relaxed">
            When a Dutch or Belgian downstream operator/trader exports Annex I goods (such as coffee, cocoa, rubber, or wood) that were already placed on the EU market under an upstream DDS, a new DDS reference number is generally not declared on export. Instead, customs uses entity-size-specific TARIC codes.
          </p>
        </div>

        <div className="overflow-x-auto bg-white rounded-3xl border border-[#e5e4de]">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#fafaf8] border-b border-[#e5e4de] text-xs font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3.5 px-5">Criteria</th>
                <th className="py-3.5 px-5 font-mono text-[#0f4c3a]">Y188</th>
                <th className="py-3.5 px-5 font-mono text-[#0f4c3a]">Y196</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e4de]">
              <tr><td className="py-3 px-5 font-semibold">Entity Size</td><td className="py-3 px-5">SME (micro / small enterprise)</td><td className="py-3 px-5">Non-SME (medium / large enterprise)</td></tr>
              <tr><td className="py-3 px-5 font-semibold">Role on Lot</td><td className="py-3 px-5">Downstream operator / trader</td><td className="py-3 px-5">Downstream operator / trader</td></tr>
              <tr><td className="py-3 px-5 font-semibold">New DDS Reference Needed?</td><td className="py-3 px-5">No</td><td className="py-3 px-5">No</td></tr>
              <tr><td className="py-3 px-5 font-semibold">5-Year Records</td><td className="py-3 px-5">Supplier, buyer, qty, upstream ref (if first downstream)</td><td className="py-3 px-5">Same + obligation to check substantiated concerns</td></tr>
              <tr><td className="py-3 px-5 font-semibold">Corresponding Re-Import Code</td><td className="py-3 px-5 font-mono">C725</td><td className="py-3 px-5 font-mono">C720</td></tr>
            </tbody>
          </table>
        </div>

        <p className="text-xs text-slate-500">
          Caveat: Confirm every customs declaration against live EU TARIC measures and your licensed customs broker. Updated 2026-12-30.
        </p>

        <Link href="/re-export" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0d1411] text-white font-semibold text-sm hover:bg-slate-800 transition">
          Run the 30-Second Customs Code Router <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <Footer />
    </div>
  );
}
