import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'EUDR Compliance for Netherlands Coffee & Cocoa Re-Exporters (Rotterdam)',
  description:
    'Built for Dutch traders in Rotterdam and Amsterdam managing inbound DDS references, intra-EU transfers to Germany, Y188/Y196 exports, and 5-year NVWA audit archives.',
  alternates: { canonical: 'https://eudr.naturexpress.in/re-export/netherlands' },
};

export default function NetherlandsReExportPage() {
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
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">Netherlands · Rotterdam &amp; Amsterdam</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
          EUDR Re-Export &amp; Allocation Ledger for Dutch Coffee &amp; Cocoa Traders
        </h1>
        <p className="text-slate-600 leading-relaxed">
          The Netherlands imported over 222,400 tonnes of green coffee in 2024 (CBI trade data), with tens of thousands of tonnes moving onward to Germany (~59,000 t) and other EU/non-EU markets. Managing partial lot splits, bonded warehouse entries, and NVWA-ready 5-year records in spreadsheets risks over-allocation and misclassified customs codes.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { stat: '222,420 t', label: 'Green coffee imported (NL, 2024)' },
            { stat: '~59,000 t', label: 'Moved onward to Germany (intra-EU)' },
            { stat: '5 Years', label: 'Mandatory downstream record retention' },
          ].map((item) => (
            <div key={item.label} className="bg-white border border-[#e5e4de] rounded-2xl p-5">
              <div className="text-2xl font-extrabold font-mono text-[#0f4c3a]">{item.stat}</div>
              <p className="text-xs text-slate-600 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
        <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3 text-sm text-slate-700">
          <h2 className="text-lg font-bold text-[#0d1411]">How Dutch Trading Desks Use NatureXpress</h2>
          <ul className="space-y-2 list-disc pl-5">
            <li>Distinguish lot-by-lot when your entity acts as <strong>First Operator (C716)</strong> vs. <strong>Downstream Trader (Y188 / Y196)</strong>.</li>
            <li>Track exact kilogram drawdowns across 12+ buyers with zero floating-point drift or ghost tonnage.</li>
            <li>Export zero-leak <strong>Broker Sheet PDFs</strong> hiding sibling buyers and masking verification tokens.</li>
            <li>Archive chronological CSV/PDF records aligned with 5-year NVWA audit expectations.</li>
          </ul>
        </div>
        <Link href="/re-export" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0d1411] text-white font-semibold text-sm hover:bg-slate-800 transition">
          Try the Rotterdam 222.4t Split Demo <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <Footer />
    </div>
  );
}
