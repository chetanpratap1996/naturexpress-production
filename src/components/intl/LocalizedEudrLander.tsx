import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileDown,
  Globe2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import Footer from '@/components/Footer';
import { buildCalUrl, buildWhatsAppUrl, SITE_URL, WHATSAPP_DISPLAY } from '@/lib/intlConfig';
import type { LanderCopy } from '@/lib/intlLanderContent';

export function LocalizedEudrLander({ copy }: { copy: LanderCopy }) {
  const pageUrl = `${SITE_URL}/${copy.locale}`;
  const whatsappUrl = buildWhatsAppUrl(copy.whatsappPrefill, `lander_${copy.locale}`);
  const calUrl = buildCalUrl(`lander_${copy.locale}`);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'NatureXpress EUDR',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: pageUrl,
        inLanguage: copy.htmlLang,
        description: copy.metaDescription,
        provider: {
          '@type': 'Organization',
          name: 'Pratwi Solutions Pvt. Ltd.',
          url: SITE_URL,
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
          description: 'Free browser-based geolocation & readiness check',
        },
      },
      {
        '@type': 'FAQPage',
        inLanguage: copy.htmlLang,
        mainEntity: copy.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <div lang={copy.htmlLang} className="min-h-screen bg-[#f4f3ee] text-[#0d1411]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#e5e4de] bg-[#f4f3ee]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" aria-label="NatureXpress EUDR Home">
            <BrandLogo />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Language switcher">
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
              <Globe2 className="w-3.5 h-3.5" /> Region:
            </span>
            {(['de', 'it', 'nl'] as const).map((code) => (
              <Link
                key={code}
                href={`/${code}`}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wide transition ${
                  code === copy.locale
                    ? 'bg-[#0f4c3a] text-white'
                    : 'bg-white border border-[#e5e4de] text-slate-600 hover:border-[#0f4c3a] hover:text-[#0f4c3a]'
                }`}
              >
                {code}
              </Link>
            ))}
            <Link
              href="/research"
              className="hidden sm:inline-flex px-3 py-1 rounded-lg text-xs font-semibold text-[#0f4c3a] hover:bg-[#eaf2ee] transition"
            >
              Benchmark
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a] bg-[#eaf2ee] border border-[#cce0d6] px-3 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {copy.badge}
                </span>
                <span className="text-xs font-medium text-slate-500">{copy.regionLabel}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-[1.08] text-[#0d1411]">
                {copy.headline}
              </h1>

              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
                {copy.subheadline}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/tools/geojson-fixer"
                  className="inline-flex items-center gap-2 bg-[#0f4c3a] text-white px-5 py-3.5 rounded-xl font-semibold text-sm hover:bg-[#0b3a2c] transition shadow-sm"
                >
                  {copy.primaryCta}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/passport/demo"
                  className="inline-flex items-center gap-2 bg-white border border-[#d8d7cf] text-[#0d1411] px-5 py-3.5 rounded-xl font-semibold text-sm hover:border-[#0f4c3a] transition"
                >
                  {copy.secondaryCta}
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0f4c3a] hover:underline"
                >
                  <MessageCircle className="w-4 h-4" />
                  {copy.whatsappCta} ({WHATSAPP_DISPLAY})
                </a>
                <Link
                  href={calUrl}
                  target={calUrl.startsWith('http') ? '_blank' : undefined}
                  rel={calUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-[#0d1411] hover:underline"
                >
                  <Calendar className="w-4 h-4" />
                  {copy.calCta}
                </Link>
              </div>

              <p className="text-xs text-slate-500 border-t border-[#e5e4de] pt-4">
                {copy.trustLine}
              </p>
            </div>

            {/* Right Column: Live Triage Snapshot Card (Illustrative) */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-[#efeee8] pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Illustrative Readiness Preview
                    </p>
                    <p className="text-sm font-bold text-[#0d1411] mt-0.5">
                      Kodagu · Wayanad Coffee Lot (Synthetic)
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    Demo Data
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl bg-[#eaf2ee] border border-[#cce0d6] p-3">
                    <div className="text-2xl font-extrabold font-mono text-[#0f4c3a]">72</div>
                    <div className="text-[11px] font-semibold text-[#0f4c3a] mt-0.5">Green</div>
                  </div>
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3">
                    <div className="text-2xl font-extrabold font-mono text-amber-800">18</div>
                    <div className="text-[11px] font-semibold text-amber-800 mt-0.5">Amber</div>
                  </div>
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3">
                    <div className="text-2xl font-extrabold font-mono text-rose-800">10</div>
                    <div className="text-[11px] font-semibold text-rose-800 mt-0.5">Red</div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Coordinate Format (WGS 84)</span>
                    <span className="font-mono font-bold text-[#0d1411]">82%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#efeee8] overflow-hidden">
                    <div className="h-full w-[82%] bg-[#0f4c3a] rounded-full" />
                  </div>

                  <div className="flex items-center justify-between text-slate-600 pt-1">
                    <span>Polygon Rule (&gt; 4 ha)</span>
                    <span className="font-mono font-bold text-[#0d1411]">72%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#efeee8] overflow-hidden">
                    <div className="h-full w-[72%] bg-amber-500 rounded-full" />
                  </div>

                  <div className="flex items-center justify-between text-slate-600 pt-1">
                    <span>Regulatory / Deforestation Check</span>
                    <span className="font-semibold text-slate-500">Not assessed</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#efeee8] flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">Remote grower link languages:</span>
                  <span className="font-mono font-semibold text-[#0d1411]">EN · HI · KN · ML · TA</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Timeline & Honest Promise */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-[#0d1411] text-[#f4f3ee] rounded-3xl p-6 sm:p-7 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Sparkles className="w-3.5 h-3.5" />
                {copy.timelineNoticeTitle}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{copy.timelineNoticeBody}</p>
            </div>
            <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 sm:p-7 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {copy.honestPromiseTitle}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{copy.honestPromiseBody}</p>
            </div>
          </div>
        </section>

        {/* Traffic Light Breakdown */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="max-w-2xl mb-7">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              {copy.trafficLightTitle}
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base">{copy.trafficLightSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-[#cce0d6] rounded-3xl p-6 space-y-2.5">
              <CheckCircle2 className="w-6 h-6 text-[#0f4c3a]" />
              <h3 className="font-bold text-lg text-[#0d1411]">{copy.greenTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.greenBody}</p>
            </div>
            <div className="bg-white border border-amber-200 rounded-3xl p-6 space-y-2.5">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              <h3 className="font-bold text-lg text-[#0d1411]">{copy.amberTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.amberBody}</p>
            </div>
            <div className="bg-white border border-rose-200 rounded-3xl p-6 space-y-2.5">
              <XCircle className="w-6 h-6 text-rose-600" />
              <h3 className="font-bold text-lg text-[#0d1411]">{copy.redTitle}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.redBody}</p>
            </div>
          </div>
        </section>

        {/* 3-Step Remote Rescue Workflow */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight mb-7 max-w-2xl">
            {copy.workflowTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {copy.workflowSteps.map((s) => (
              <div
                key={s.step}
                className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3"
              >
                <span className="inline-block font-mono text-xs font-bold text-[#0f4c3a] bg-[#eaf2ee] px-2.5 py-1 rounded-md">
                  STEP {s.step}
                </span>
                <h3 className="font-bold text-lg">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Sample Buyer Passport + Local Terminology */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#e5e4de] rounded-3xl p-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
                Buyer Passport
              </span>
              <h2 className="text-2xl font-extrabold font-display tracking-tight">
                {copy.passportTitle}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.passportSubtitle}</p>
              <p className="text-xs text-slate-500 bg-[#f7f7f4] border border-[#e5e4de] rounded-xl p-3">
                {copy.passportDisclaimer}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/passport/demo"
                className="inline-flex items-center gap-2 bg-[#0d1411] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-800 transition"
              >
                {copy.passportCtaDemo} <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="/sample_report.pdf"
                download
                className="inline-flex items-center gap-2 bg-[#eaf2ee] text-[#0f4c3a] border border-[#cce0d6] px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#dcebe3] transition"
              >
                <FileDown className="w-4 h-4" />
                {copy.passportCtaPdf}
              </a>
            </div>
          </div>

          <div className="bg-white border border-[#e5e4de] rounded-3xl p-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0f4c3a]">
              Local Compliance Reference
            </span>
            <h2 className="text-2xl font-extrabold font-display tracking-tight">
              {copy.termsTitle}
            </h2>
            <dl className="divide-y divide-[#efeee8] text-sm">
              {copy.termsRows.map((row) => (
                <div key={row.label} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-slate-500 font-medium">{row.label}</dt>
                  <dd className="font-semibold text-[#0d1411] sm:text-right">{row.value}</dd>
                </div>
              ))}
            </dl>
            {copy.extraLink && (
              <Link
                href={copy.extraLink.href}
                className="block mt-3 p-4 rounded-2xl bg-[#f7f7f4] border border-[#e5e4de] hover:border-[#0f4c3a] transition"
              >
                <div className="text-sm font-bold text-[#0f4c3a] flex items-center gap-1.5">
                  {copy.extraLink.label} <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <p className="text-xs text-slate-600 mt-1">{copy.extraLink.description}</p>
              </Link>
            )}
          </div>
        </section>

        {/* Honest Fit Matrix */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-[#cce0d6] rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0f4c3a]">{copy.whoForTitle}</h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {copy.whoForItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0f4c3a] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-700">{copy.whoNotForTitle}</h2>
            <ul className="space-y-2 text-sm text-slate-600">
              {copy.whoNotForItems.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-2" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight mb-6">
            {copy.faqTitle}
          </h2>
          <div className="space-y-3">
            {copy.faqs.map((faq) => (
              <details
                key={faq.q}
                className="group bg-white border border-[#e5e4de] rounded-2xl px-5 py-4"
              >
                <summary className="font-semibold text-sm sm:text-base cursor-pointer list-none flex items-center justify-between gap-4">
                  <span>{faq.q}</span>
                  <span className="text-[#0f4c3a] text-lg leading-none group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="text-sm text-slate-600 leading-relaxed mt-3 pt-3 border-t border-[#efeee8]">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Bottom Open Proof Strip */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className="bg-white border border-[#e5e4de] rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
            <span className="font-semibold text-slate-700">
              Open verification: test our rules yourself before any sales call.
            </span>
            <div className="flex flex-wrap items-center gap-4 font-bold text-[#0f4c3a]">
              <Link href="/research/dirty-gps-test" className="hover:underline">
                Dirty GPS Test Dataset →
              </Link>
              <Link href="/research/data-quality-standard" className="hover:underline">
                Data Quality Standard v1.0 →
              </Link>
              <Link href="/research/ai-visibility-index" className="hover:underline">
                50-Prompt AI Index →
              </Link>
              <Link href="/pricing?region=eu" className="hover:underline">
                EU Pricing (EUR) →
              </Link>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 pt-4">
          <div className="bg-[#0f4c3a] text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
                {copy.footerCtaTitle}
              </h2>
              <p className="text-emerald-100 text-sm sm:text-base">{copy.footerCtaBody}</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/check"
                className="inline-flex items-center gap-2 bg-white text-[#0d1411] px-5 py-3 rounded-xl text-sm font-bold hover:bg-[#f4f3ee] transition"
              >
                {copy.primaryCta} <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#0d1411] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-slate-800 transition"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
