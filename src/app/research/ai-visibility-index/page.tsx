import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { AiVisibilityExplorer } from '@/components/research/AiVisibilityExplorer';
import { BENCHMARK_ENGINES } from '@/lib/benchmarkData';
import { SITE_URL } from '@/lib/intlConfig';

export const metadata: Metadata = {
  title: '50-Prompt EUDR AI Visibility Index (600-Response Protocol)',
  description:
    'Frozen 50-prompt × 4-engine × 3-run (600-response) benchmark measuring how ChatGPT, Claude, Gemini, and Perplexity discover and cite EUDR software — strictly separate from product capability.',
  alternates: { canonical: `${SITE_URL}/research/ai-visibility-index` },
};

const METRICS = [
  { name: 'Brand Mention Rate', def: '% of responses mentioning a platform (not counted as a recommendation).' },
  { name: 'Recommendation Rate', def: '% of responses explicitly recommending the platform as a viable option.' },
  { name: '#1 Recommendation Rate', def: '% of responses placing the platform first for the buyer scenario.' },
  { name: 'Citation Share', def: 'Share of cited URLs belonging directly to the brand domain.' },
  { name: 'Pricing / Rule Accuracy', def: '% of factual claims verified accurate against official documentation.' },
  { name: 'Run Stability', def: 'Consistency across 3 repeated runs per prompt and engine.' },
];

export default function AiVisibilityIndexPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: 'NatureXpress EUDR 50-Prompt AI Visibility Index Protocol v1.0',
    description:
      '50 deduplicated prompts across 5 buyer-intent clusters and 4 languages (EN, DE, IT, NL) designed for 600-response AI search visibility auditing.',
    url: `${SITE_URL}/research/ai-visibility-index`,
    datePublished: '2026-12-30',
    creator: { '@type': 'Organization', name: 'NatureXpress EUDR', url: SITE_URL },
  };

  return (
    <div className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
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
            Protocol Frozen Dec 30, 2026 · Zero Fabricated Scores
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-tight">
            EUDR 50-Prompt AI Visibility Index
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
            Asking chatbots 50 questions measures <strong>who AI mentions</strong>, not whose software is better.
            That is why we keep this study completely separate from the{' '}
            <Link href="/research/dirty-gps-test" className="text-[#0f4c3a] font-semibold underline">
              Open Dirty GPS Benchmark
            </Link>
            . Every prompt below is frozen for a reproducible 600-response audit (50 prompts × 4 engines × 3 runs).
          </p>
        </section>

        {/* Methodology Summary */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-5">
            <div className="text-3xl font-extrabold font-mono text-[#0f4c3a]">50</div>
            <div className="text-xs font-semibold text-slate-600 mt-1">Deduplicated Frozen Prompts</div>
          </div>
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-5">
            <div className="text-3xl font-extrabold font-mono text-[#0f4c3a]">4</div>
            <div className="text-xs font-semibold text-slate-600 mt-1">
              {BENCHMARK_ENGINES.map((e) => e.split(' ')[0]).join(' · ')}
            </div>
          </div>
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-5">
            <div className="text-3xl font-extrabold font-mono text-[#0f4c3a]">3×</div>
            <div className="text-xs font-semibold text-slate-600 mt-1">Repeated Runs (Variance Check)</div>
          </div>
          <div className="bg-white border border-[#e5e4de] rounded-2xl p-5">
            <div className="text-3xl font-extrabold font-mono text-[#0f4c3a]">600</div>
            <div className="text-xs font-semibold text-slate-600 mt-1">Total Planned Logged Responses</div>
          </div>
        </section>

        {/* Metrics Rubric */}
        <section className="bg-white border border-[#e5e4de] rounded-3xl p-6 sm:p-7 space-y-4">
          <h2 className="text-xl font-extrabold font-display">Published Measurement Rubric</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {METRICS.map((m) => (
              <div key={m.name} className="rounded-2xl bg-[#fafaf8] border border-[#efeee8] p-4">
                <div className="font-bold text-[#0d1411]">{m.name}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{m.def}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive 50-Prompt Explorer */}
        <AiVisibilityExplorer />
      </main>

      <Footer />
    </div>
  );
}
