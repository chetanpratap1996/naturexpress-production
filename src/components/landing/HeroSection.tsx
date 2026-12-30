'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  FileText,
  CheckCircle,
  MapPin,
  ShieldCheck,
  CalendarBlank,
  Sparkle,
  Bank,
  Translate,
  LockKey,
  QrCode,
  WhatsappLogo,
  CurrencyInr,
  Play,
} from '@phosphor-icons/react';
import { ProductVideoModal } from '@/components/landing/ProductVideoSection';
import { playTap } from '@/lib/microFeedback';

const SHOWCASE_TABS = [
  { id: 'kisan', label: '1. Kisan Passport' },
  { id: 'gate', label: '2. Advance Shield' },
  { id: 'traces', label: '3. TRACES NT XML' },
] as const;

export default function HeroSection() {
  const [activeTab, setActiveTab] = useState<'kisan' | 'gate' | 'traces'>('kisan');
  const [videoOpen, setVideoOpen] = useState(false);

  return (
    <section className="relative bg-[#f7f7f4] border-b border-[#e5e4de] overflow-hidden">
      {/* Subtle topographic grid + botanical radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e5e4de_1px,transparent_1px),linear-gradient(to_bottom,#e5e4de_1px,transparent_1px)] bg-[size:56px_56px] opacity-40 [mask-image:radial-gradient(ellipse_85%_70%_at_50%_15%,#000_45%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(15,76,58,0.09)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: World-First Farmer-First Hook + Exporter Value Prop */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#eaf2ee] border border-[#cce0d6] text-[#0f4c3a] text-xs font-bold tracking-wide uppercase mb-6">
              <Sparkle size={14} weight="duotone" />
              Farmer-First EUDR · Built for India
            </div>

            <h1 className="font-[family-name:var(--font-outfit)] text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-[#0d1411] tracking-tight leading-[1.05] mb-5">
              Prepare EU Buyer Evidence in{' '}
              <span className="text-[#0f4c3a] relative inline-block">
                Minutes
                <svg aria-hidden="true" viewBox="0 0 220 12" className="absolute -bottom-1.5 left-0 w-full h-3 text-emerald-500/40">
                  <path d="M 2 9 Q 110 1 218 8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              , Not Weeks.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              Other EUDR tools fail because farmers refuse to share land GPS. NatureXpress gives every farmer a{' '}
              <strong className="text-slate-900">5-language Kisan Digital Passport &amp; Bankable Farm Khata</strong>—so they happily share plots in 60 seconds, while you screen aggregator lots{' '}
              <strong className="text-slate-900">before paying an advance</strong> and export TRACES NT GeoJSON &amp; Audit Dossiers.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-4">
              <Link
                href="/signup"
                className="group inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0f4c3a] hover:bg-[#0b3b2d] text-white font-bold text-sm sm:text-base shadow-[0_8px_24px_rgba(15,76,58,0.28)] transition-all hover:-translate-y-0.5"
              >
                Test 5 Farm Plots Free
                <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="/sample_report.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm sm:text-base border border-[#e5e4de] shadow-xs transition-all hover:-translate-y-0.5"
              >
                <FileText size={16} weight="duotone" className="text-[#0f4c3a]" />
                Sample Audit Dossier
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 mb-10">
              <span>Complimentary 5-plot satellite check</span>
              <span className="hidden sm:inline text-slate-300">•</span>
              <span>No credit card required</span>
              <span className="hidden sm:inline text-slate-300">•</span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-semibold text-[#0f4c3a] hover:underline underline-offset-2"
              >
                <CalendarBlank size={15} weight="duotone" />
                Book 15-min walkthrough
              </Link>
              <span className="hidden sm:inline text-slate-300">•</span>
              <button
                type="button"
                onClick={() => { setVideoOpen(true); playTap(); }}
                className="inline-flex items-center gap-1.5 font-bold text-[#0f4c3a] hover:underline underline-offset-2 cursor-pointer bg-transparent border-none p-0"
              >
                <Play size={14} weight="fill" />
                Watch Product Film
              </button>
            </div>
            <ProductVideoModal open={videoOpen} onClose={() => setVideoOpen(false)} />

            {/* Factual EUDR Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#e5e4de]">
              {[
                { val: '5 Languages', sub: 'EN · हिं · ಕ · മ · த' },
                { val: '10m Sentinel-2', sub: 'Dec 31, 2020 baseline' },
                { val: 'Art. 9 & 12', sub: 'Polygon + 5-yr vault' },
                { val: 'TRACES NT', sub: 'Ready XML & GeoJSON' },
              ].map((m) => (
                <div key={m.val}>
                  <div className="font-[family-name:var(--font-outfit)] text-base sm:text-lg font-extrabold text-[#0d1411] tabular-nums">
                    {m.val}
                  </div>
                  <div className="text-xs text-slate-500">{m.sub}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Interactive 3-Perspective Product Showcase (Farmer + Exporter + EU Customs) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="rounded-3xl bg-white border border-[#e5e4de] shadow-[0_24px_64px_rgba(13,20,17,0.12)] overflow-hidden">
              {/* Top Interactive Switcher */}
              <div className="px-4 py-3 bg-[#f7f7f4] border-b border-[#e5e4de] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex gap-1.5 flex-wrap">
                  {SHOWCASE_TABS.map((t) => {
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => { setActiveTab(t.id); playTap(); }}
                        className={`relative px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          active ? 'text-white' : 'text-slate-600 hover:text-[#0d1411] hover:bg-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="hero-showcase-pill"
                            className="absolute inset-0 rounded-lg bg-[#0f4c3a]"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <span className="relative z-10">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] font-semibold text-[#0f4c3a] bg-[#eaf2ee] px-2.5 py-1 rounded-full">
                  Live Workflow
                </span>
              </div>

              <div className="p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  {activeTab === 'kisan' && (
                    <motion.div
                      key="kisan"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {/* Farmer Passport Header */}
                      <div className="rounded-2xl bg-[#0f4c3a] text-white p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                              Kisan Digital Passport · No App Needed
                            </div>
                            <div className="font-[family-name:var(--font-outfit)] text-lg font-extrabold mt-1">
                              Ramesh Gowda · Chikmagalur
                            </div>
                            <div className="text-xs text-emerald-100/80 flex items-center gap-1 mt-0.5">
                              <MapPin size={13} weight="fill" />
                              3.2 ha Arabica · 13.3161° N, 75.7720° E
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[11px] font-bold text-emerald-200 shrink-0">
                            0.00% Loss
                          </span>
                        </div>
                      </div>

                      {/* Why Farmers Love Sharing (The World-First Moat) */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="p-3 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                          <Bank size={18} weight="duotone" className="text-[#0f4c3a] mb-1.5" />
                          <div className="text-xs font-bold text-[#0d1411]">Bankable Khata</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Harvest &amp; sales PDF usable for KCC &amp; bank loans
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                          <Translate size={18} weight="duotone" className="text-[#0f4c3a] mb-1.5" />
                          <div className="text-xs font-bold text-[#0d1411]">5 Indian Languages</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            English, हिन्दी, ಕನ್ನಡ, മലയാളം, தமிழ்
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
                          <LockKey size={18} weight="duotone" className="text-[#0f4c3a] mb-1.5" />
                          <div className="text-xs font-bold text-[#0d1411]">Export-Only Privacy</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Used strictly for EU buyer traceability &amp; compliance
                          </div>
                        </div>
                      </div>

                      {/* WhatsApp 1-Tap Outcome */}
                      <div className="p-3.5 rounded-xl bg-[#eaf2ee]/70 border border-[#cce0d6] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <WhatsappLogo size={20} weight="duotone" className="text-[#0f4c3a] shrink-0" />
                          <span className="text-xs font-semibold text-[#0d1411]">
                            Farmer submits GPS + gets Plot Certificate in 60 sec
                          </span>
                        </div>
                        <CheckCircle size={18} weight="fill" className="text-[#0f4c3a] shrink-0" />
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'gate' && (
                    <motion.div
                      key="gate"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <div className="rounded-2xl bg-[#0d1411] text-white p-4 sm:p-5 space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono font-bold text-emerald-400">
                            PRE-PURCHASE ADVANCE SHIELD
                          </span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                            SAFE TO PAY ADVANCE
                          </span>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-slate-300">Lot Offered vs. Verified Yield Ceiling</span>
                            <span className="font-mono font-bold text-emerald-300">2,000 / 2,480 kg</span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full w-[81%] rounded-full bg-gradient-to-r from-[#0f4c3a] to-emerald-400" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5 text-xs pt-1">
                          <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                            <div className="text-slate-400 text-[10px] uppercase">Duplicate Pins</div>
                            <div className="font-mono font-bold text-emerald-300 mt-0.5">0 overlaps</div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
                            <div className="text-slate-400 text-[10px] uppercase">Sentinel-2 (10m)</div>
                            <div className="font-mono font-bold text-emerald-300 mt-0.5">0.00% loss</div>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#f7f7f4] border border-[#e5e4de] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <CurrencyInr size={18} weight="duotone" className="text-[#0f4c3a] shrink-0" />
                          <span className="text-xs font-semibold text-[#0d1411]">
                            Blocks deforested or inflated lots before ₹15L+ advance leaves your bank
                          </span>
                        </div>
                        <ShieldCheck size={18} weight="fill" className="text-[#0f4c3a] shrink-0" />
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'traces' && (
                    <motion.div
                      key="traces"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <div className="rounded-2xl bg-[#0d1411] text-white p-4 sm:p-5 font-mono text-xs space-y-1.5">
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                          <span className="text-emerald-400 font-bold">TRACES NT · DDS XML</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            RFC 7946 VALID
                          </span>
                        </div>
                        <div className="text-emerald-300">&lt;DDSReference&gt;<span className="text-white">NX-DDS-2026-00419</span>&lt;/DDSReference&gt;</div>
                        <div className="text-emerald-300">&lt;HSCode&gt;<span className="text-white">0901.11 · Green Coffee</span>&lt;/HSCode&gt;</div>
                        <div className="text-emerald-300">&lt;PlotsVerified&gt;<span className="text-white">180 (142 Point · 38 Polygon)</span>&lt;/PlotsVerified&gt;</div>
                        <div className="text-emerald-300">&lt;RiskVerdict&gt;<span className="text-emerald-400">NEGLIGIBLE (0.00% Loss)</span>&lt;/RiskVerdict&gt;</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#eaf2ee]/70 border border-[#cce0d6] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <QrCode size={20} weight="duotone" className="text-[#0f4c3a] shrink-0" />
                          <div>
                            <div className="text-xs font-bold text-[#0d1411]">EU Buyer Verification Passport</div>
                            <div className="text-[11px] text-slate-600">Shareable live QR link + 5-Year Art. 12 Vault</div>
                          </div>
                        </div>
                        <CheckCircle size={18} weight="fill" className="text-[#0f4c3a] shrink-0" />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
