import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Database, FileCheck2, FlaskConical, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { SITE_URL } from '@/lib/intlConfig';

export const metadata: Metadata = {
  title: 'Open EUDR Research, Dirty GPS Benchmark & Standards',
  description:
    'Transparent, reproducible EUDR research from NatureXpress: the Open Dirty GPS synthetic test dataset, the 50-prompt × 4-engine AI Visibility Index protocol, and the Indian Coffee Supplier Data Quality Standard v1.0.',
  alternates: { canonical: `${SITE_URL}/research` },
};

export default function ResearchHubPage() {
  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <header className="sticky top-0 z-40 border-b border-[#e5e4de] bg-[#f4f3ee]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/"><BrandLogo /></Link>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/de" className="px-2.5 py-1 rounded-md bg-white border border-[#e5e4de] hover:border-[#0f4c3a]">DE</Link>
            <Link href="/it" className="px-2.5 py-1 rounded-md bg-white border border-[#e5e4de] hover:border-[#0f4c3a]">IT</Link>
            <Link href="/nl" className="px-2.5 py-1 rounded-md bg-white border border-[#e5e4de] hover:border-[#0f4c3a]">NL</Link>
            <Link href="/tools/geojson-fixer" className="hidden sm:inline-flex items-center gap-1 text-[#0f4c3a] hover:underline">
              Free Checker <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Open Research · Zero Fabricated Scores
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-tight">
            EUDR Evidence &amp; Benchmark Hub
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
            Self-promotional rankings help nobody. We separate <strong>hard geolocation testing</strong> from{' '}
            <strong>AI search visibility</strong>, publish the exact synthetic files and prompts openly, and mark
            every unverified competitor capability transparently.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/research/dirty-gps-test"
            className="group bg-white border border-[#e5e4de] rounded-3xl p-7 flex flex-col justify-between gap-6 hover:border-[#0f4c3a] transition shadow-xs"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#eaf2ee] text-[#0f4c3a] flex items-center justify-center">
                <FlaskConical className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f4c3a]">
                Asset 01 · Technical Proof
              </span>
              <h2 className="text-xl font-extrabold font-display">
                The Open &ldquo;Dirty GPS&rdquo; Test
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Downloadable synthetic Indian coffee dataset with 8 planted defects: swapped lat/lon,
                bow-tie polygons, &gt;4 ha points, duplicates, and low-precision decimals.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] group-hover:translate-x-0.5 transition-transform">
              Open Test Dataset <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <Link
            href="/research/ai-visibility-index"
            className="group bg-white border border-[#e5e4de] rounded-3xl p-7 flex flex-col justify-between gap-6 hover:border-[#0f4c3a] transition shadow-xs"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#eaf2ee] text-[#0f4c3a] flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f4c3a]">
                Asset 02 · GEO Protocol
              </span>
              <h2 className="text-xl font-extrabold font-display">
                50-Prompt AI Visibility Index
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Frozen 50-prompt × 4-engine × 3-run (600-response) benchmark protocol tracking
                ChatGPT, Claude, Gemini, and Perplexity — strictly separate from software quality.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] group-hover:translate-x-0.5 transition-transform">
              Explore 50 Prompts <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <Link
            href="/research/data-quality-standard"
            className="group bg-white border border-[#e5e4de] rounded-3xl p-7 flex flex-col justify-between gap-6 hover:border-[#0f4c3a] transition shadow-xs"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-[#eaf2ee] text-[#0f4c3a] flex items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f4c3a]">
                Asset 03 · Open Standard
              </span>
              <h2 className="text-xl font-extrabold font-display">
                Indian Coffee Data Quality Standard v1.0
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Clear engineering specification separating coordinate validity, geometry validity,
                document completeness, traceability linkage, and legal compliance.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c3a] group-hover:translate-x-0.5 transition-transform">
              Read Specification <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
