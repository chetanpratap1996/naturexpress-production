import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'EUDR Compliance for Belgium Cocoa & Coffee Traders (Antwerp)',
  description:
    'Built for Antwerp port cocoa, coffee, and timber traders managing bonded warehouse status, downstream allocations, Y188/Y196 export routing, and 5-year FPS Health audit packs.',
  alternates: { canonical: 'https://eudr.naturexpress.in/re-export/belgium' },
};

export default function BelgiumReExportPage() {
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
        <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">Belgium · Port of Antwerp</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
          EUDR Re-Export &amp; Bonded Storage Ledger for Belgian Traders
        </h1>
        <p className="text-slate-600 leading-relaxed">
          Antwerp is one of the world’s largest hubs for stored green coffee and cocoa. Traders juggling bonded warehouse stock (suspensive procedures outside EUDR filing until released), intra-EU dispatches, and non-EU re-exports need exact per-lot role classification and immutable allocation records for FPS Health (FOD Volksgezondheid) reviews.
        </p>
        <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3 text-sm text-slate-700">
          <h2 className="text-lg font-bold text-[#0d1411]">Key Capabilities for Belgian Desks</h2>
          <ul className="space-y-2 list-disc pl-5">
            <li><strong>EN / NL / FR</strong> desk labels for multilingual teams across Flanders and Wallonia.</li>
            <li>Clear separation of <strong>Customs Warehouse / Transit</strong> stock from released Union goods.</li>
            <li>Deterministic routing between <strong>C716</strong>, <strong>Y188</strong>, <strong>Y196</strong>, <strong>C725</strong>, <strong>C720</strong>, and <strong>C718</strong>.</li>
            <li>Zero-leak buyer handoff PDFs protecting commercial counterparties and upstream suppliers.</li>
          </ul>
        </div>
        <Link href="/re-export" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0d1411] text-white font-semibold text-sm hover:bg-slate-800 transition">
          Open Free Re-Export Desk <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <Footer />
    </div>
  );
}
