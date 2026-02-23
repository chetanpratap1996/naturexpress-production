'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  ArrowRight,
  CheckCircle,
  Globe,
  ShieldCheck,
  Satellite,
  FileText,
  TrendingUp,
  Menu,
  X,
  Loader2,
  AlertTriangle,
  Lock,
  FileCheck,
  MapPin,
  BarChart3,
  ChevronRight,
  Mail,
  Building2,
  Zap,
  Shield,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Static data
// ─────────────────────────────────────────────────────────────────────────────

const PAIN_POINTS = [
  'Auto-generate Due Diligence Statements (DDS)',
  'Satellite deforestation risk detection per farm plot',
  'TRACES NT-compatible XML — EU submission ready',
  'Bulk farmer GPS upload via Excel/CSV in minutes',
];

const STATS = [
  { value: '1,200+', label: 'Farmers Verified' },
  { value: '340+',   label: 'DDS Generated' },
  { value: '98.6%',  label: 'Compliance Rate' },
  { value: '27',     label: 'EU Member States' },
];

const FEATURES = [
  {
    icon: Satellite,
    accent: '#3b82f6',
    bg: '#eff6ff',
    title: 'Satellite Risk Detection',
    desc: 'Sentinel-2 monitoring verifies zero-deforestation per GPS plot — traceable back to the Dec 2020 cutoff with full audit evidence.',
  },
  {
    icon: MapPin,
    accent: '#059669',
    bg: '#ecfdf5',
    title: 'Farm-to-Shipment Traceability',
    desc: 'Map individual farmers to final shipments. Manage GPS polygons, farmer IDs, and legality documentation in one dashboard.',
  },
  {
    icon: FileText,
    accent: '#7c3aed',
    bg: '#f5f3ff',
    title: 'Auto DDS Engine',
    desc: 'Generate compliant Due Diligence Statements in minutes. Direct TRACES-NT XML export for seamless EU customs declarations.',
  },
  {
    icon: BarChart3,
    accent: '#d97706',
    bg: '#fffbeb',
    title: 'Compliance Analytics',
    desc: 'Real-time dashboard with compliance rates, risk scores, and shipment status — everything auditors need in one view.',
  },
  {
    icon: FileCheck,
    accent: '#e11d48',
    bg: '#fff1f2',
    title: 'GST Invoice Generation',
    desc: 'Automatic GST-compliant invoices with every compliance package. No separate billing tool required.',
  },
  {
    icon: Zap,
    accent: '#0d9488',
    bg: '#f0fdfa',
    title: 'Bulk CSV Upload',
    desc: 'Upload hundreds of farmer records in one file. Our engine validates, geo-codes, and runs satellite checks automatically.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Upload Farmer Data',
    desc: 'Import supplier and farmer GPS data via CSV or Excel. Every coordinate validated instantly.',
  },
  {
    step: '02',
    title: 'Satellite Verification',
    desc: 'Each farm plot cross-checked against global deforestation databases. Risk flags raised automatically.',
  },
  {
    step: '03',
    title: 'Generate DDS + XML',
    desc: 'One click generates your Due Diligence Statement and TRACES NT XML, ready for EU submission.',
  },
  {
    step: '04',
    title: 'Submit + Stay Compliant',
    desc: 'Download your compliance package, submit to EU customs, and track regulatory updates from your dashboard.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const router = useRouter();
  const { login, user } = useApp();

  const [email,             setEmail]             = useState('');
  const [company,           setCompany]           = useState('');
  const [loading,           setLoading]           = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [mobileMenuOpen,    setMobileMenuOpen]    = useState(false);
  const [activePersona,     setActivePersona]     = useState<'Exporter' | 'Importer' | 'Trader'>('Exporter');
  const [formError,         setFormError]         = useState('');

  // ── Session hydration ─────────────────────────────────────────────────────
  useEffect(() => {
    const checkAuth = async () => {
      const savedUser =
        localStorage.getItem('naturexpress_auth') ||
        localStorage.getItem('naturexpress_session') ||
        localStorage.getItem('nx_user');

      if (savedUser) {
        try {
          const userData = JSON.parse(savedUser);
          if (!user) {
            await login(userData.email, userData.company || userData.companyName);
          }
          setTimeout(() => router.replace('/dashboard'), 100);
          // Safety: if redirect doesn't happen within 3s, show login page
          setTimeout(() => setIsCheckingSession(false), 3000);
        } catch {
          localStorage.removeItem('naturexpress_auth');
          localStorage.removeItem('naturexpress_session');
          localStorage.removeItem('nx_user');
          setIsCheckingSession(false);
        }
      } else {
        setIsCheckingSession(false);
      }
    };
    checkAuth();
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Login handler ─────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!email.trim() || !company.trim()) {
      setFormError('Both fields are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1200));
      localStorage.setItem('naturexpress_session', JSON.stringify({ email, company }));
      await login(email, company);
      router.push('/dashboard');
    } catch {
      setFormError('Login failed. Please try again.');
      setLoading(false);
    }
  };

  // ── Session spinner ───────────────────────────────────────────────────────
  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-blue-700 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Restoring your session…</p>
        </div>
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* ═══════════════════════════════════════════════════════════════════
          URGENCY STRIP — fixed at very top, above nav
      ═══════════════════════════════════════════════════════════════════ */}
      <div
        style={{ backgroundColor: '#14532d' }}
        className="w-full z-50 py-2 px-4 text-center"
      >
        <p className="text-xs sm:text-sm font-semibold text-green-100 leading-tight">
          <span className="font-black text-white">⚠ EU enforcement is active.</span>
          {' '}Non-compliant shipments face customs hold and market bans.{' '}
          <button
            onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
            className="underline text-green-200 font-black hover:text-white transition-colors"
          >
            Get compliant now →
          </button>
        </p>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          NAVIGATION — sticky below urgency strip
      ═══════════════════════════════════════════════════════════════════ */}
      <nav
        className="sticky top-0 z-40 w-full border-b"
        style={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">

          {/* Logo */}
          <div
            className="flex items-center gap-2 cursor-pointer flex-shrink-0"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <img
              src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png"
              alt="NatureXpress"
              className="h-8 sm:h-10 w-auto object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const sib = e.currentTarget.nextElementSibling as HTMLElement;
                if (sib) sib.classList.remove('hidden');
              }}
            />
            <span className="hidden text-lg font-black" style={{ color: '#1e3a8a' }}>NatureXpress</span>
          </div>

          {/* Desktop nav links — center */}
          <div className="hidden md:flex items-center gap-8">
            {[
              { label: 'Platform',     href: '#platform' },
              { label: 'How It Works', href: '#how-it-works' },
              { label: 'Compliance',   href: '#compliance' },
            ].map(link => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop right CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-sm font-bold text-slate-600 hover:text-blue-700 transition-colors px-3 py-2"
            >
              Log In
            </button>
            <button
              onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-sm font-bold text-white px-5 py-2.5 rounded-lg transition-all"
              style={{ backgroundColor: '#1d4ed8' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e40af')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#1d4ed8')}
            >
              Start Free →
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-md"
            style={{ color: '#475569' }}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div
            className="md:hidden px-6 py-6 flex flex-col gap-5 border-t"
            style={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
          >
            {[
              { label: 'Platform',     href: '#platform' },
              { label: 'How It Works', href: '#how-it-works' },
              { label: 'Compliance',   href: '#compliance' },
            ].map(link => (
              <a
                key={link.href}
                href={link.href}
                className="text-base font-bold text-slate-700 hover:text-blue-700 transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full text-white py-3.5 rounded-xl font-bold text-base mt-1"
              style={{ backgroundColor: '#1d4ed8' }}
            >
              Access Dashboard →
            </button>
          </div>
        )}
      </nav>

      {/* ═══════════════════════════════════════════════════════════════════
          HERO — dark navy, reliable solid colour (no gradient that can fail)
      ═══════════════════════════════════════════════════════════════════ */}
      <section style={{ backgroundColor: '#f0f4ff' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">

          {/* Mobile: stack vertically. Login card FIRST on mobile, value prop below. */}
          {/* Desktop: side-by-side — value left (7 cols), login card right (5 cols) */}
          <div className="flex flex-col lg:grid lg:grid-cols-12 gap-10 lg:gap-14 items-start lg:items-center">

            {/* ── LOGIN CARD — top on mobile, right on desktop ─────────── */}
            <div
              id="login-card"
              className="w-full lg:col-span-5 lg:order-2"
            >
              <div
                className="rounded-2xl overflow-hidden"
                style={{ boxShadow: '0 8px 40px rgba(29,78,216,0.15), 0 2px 8px rgba(0,0,0,0.06)', border: '1px solid #bfdbfe' }}
              >
                {/* Card header */}
                <div style={{ backgroundColor: '#1d4ed8' }} className="px-6 py-5">
                  <h2 className="text-xl font-black text-white leading-tight">
                    Access Your Compliance Dashboard
                  </h2>
                  <p className="text-blue-200 text-sm mt-1 font-medium">
                    Free to start. No credit card required.
                  </p>
                </div>

                {/* Persona selector */}
                <div className="bg-white px-6 pt-5 pb-0">
                  <p
                    className="text-xs font-black uppercase tracking-widest mb-2"
                    style={{ color: '#94a3b8' }}
                  >
                    I am a
                  </p>
                  <div className="flex gap-2">
                    {(['Exporter', 'Importer', 'Trader'] as const).map(persona => (
                      <button
                        key={persona}
                        type="button"
                        onClick={() => setActivePersona(persona)}
                        className="flex-1 py-2.5 rounded-lg text-xs font-bold transition-all border-2"
                        style={
                          activePersona === persona
                            ? { backgroundColor: '#1d4ed8', color: '#ffffff', borderColor: '#1d4ed8' }
                            : { backgroundColor: '#f8fafc', color: '#64748b', borderColor: '#e2e8f0' }
                        }
                      >
                        {persona}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form */}
                <form onSubmit={handleLogin} className="bg-white px-6 py-5 space-y-4">

                  {/* Company name field */}
                  <div>
                    <label
                      className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                      style={{ color: '#64748b' }}
                    >
                      Company Name
                    </label>
                    <div className="relative">
                      <Building2
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: '#94a3b8' }}
                      />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Agro Exports Pvt Ltd"
                        className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-semibold outline-none transition-all"
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '2px solid #e2e8f0',
                          color: '#0f172a',
                        }}
                        onFocus={e => (e.currentTarget.style.borderColor = '#1d4ed8')}
                        onBlur={e => (e.currentTarget.style.borderColor = '#e2e8f0')}
                        value={company}
                        onChange={e => { setCompany(e.target.value); setFormError(''); }}
                      />
                    </div>
                  </div>

                  {/* Email field */}
                  <div>
                    <label
                      className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                      style={{ color: '#64748b' }}
                    >
                      Corporate Email
                    </label>
                    <div className="relative">
                      <Mail
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: '#94a3b8' }}
                      />
                      <input
                        type="email"
                        required
                        placeholder="name@company.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl text-sm font-semibold outline-none transition-all"
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '2px solid #e2e8f0',
                          color: '#0f172a',
                        }}
                        onFocus={e => (e.currentTarget.style.borderColor = '#1d4ed8')}
                        onBlur={e => (e.currentTarget.style.borderColor = '#e2e8f0')}
                        value={email}
                        onChange={e => { setEmail(e.target.value); setFormError(''); }}
                      />
                    </div>
                  </div>

                  {/* Inline error */}
                  {formError && (
                    <div
                      className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold"
                      style={{ backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}
                    >
                      <AlertTriangle size={13} />
                      {formError}
                    </div>
                  )}

                  {/* Submit */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2 transition-all mt-1"
                    style={{ backgroundColor: loading ? '#93c5fd' : '#1d4ed8', cursor: loading ? 'not-allowed' : 'pointer' }}
                    onMouseEnter={e => { if (!loading) e.currentTarget.style.backgroundColor = '#1e40af'; }}
                    onMouseLeave={e => { if (!loading) e.currentTarget.style.backgroundColor = '#1d4ed8'; }}
                  >
                    {loading ? (
                      <><Loader2 size={18} className="animate-spin" /> Verifying…</>
                    ) : (
                      <>Access Compliance Dashboard <ArrowRight size={16} /></>
                    )}
                  </button>

                  {/* Secondary CTAs */}
                  <div className="flex items-center justify-between pt-0.5">
                    <a
                      href="mailto:support@eudr.naturexpress.in"
                      className="text-xs font-semibold transition-colors"
                      style={{ color: '#64748b' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#1d4ed8')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                    >
                      Request a Demo
                    </a>
                    <a
                      href="/privacy"
                      className="text-xs font-semibold transition-colors"
                      style={{ color: '#94a3b8' }}
                    >
                      Privacy Policy
                    </a>
                  </div>
                </form>

                {/* Security strip */}
                <div
                  className="px-6 py-3 flex flex-wrap items-center justify-center gap-4"
                  style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#64748b' }}>
                    <Lock size={12} style={{ color: '#16a34a' }} />
                    End-to-end encrypted
                  </span>
                  <span style={{ color: '#cbd5e1' }}>·</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#64748b' }}>
                    <ShieldCheck size={12} style={{ color: '#16a34a' }} />
                    Data never sold
                  </span>
                </div>
              </div>
            </div>

            {/* ── VALUE PROPOSITION — below on mobile, left on desktop ─── */}
            <div className="w-full lg:col-span-7 lg:order-1 space-y-6">

              {/* Regulation pill */}
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold"
                style={{ backgroundColor: '#dbeafe', border: '1px solid #bfdbfe', color: '#1e40af' }}
              >
                <Globe size={12} />
                EU Regulation 2023/1115 — EUDR Compliance Platform
              </div>

              {/* Main headline */}
              <h1
                className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight"
                style={{ color: '#0f172a' }}
              >
                Stop Risking{' '}
                <span style={{ color: '#1d4ed8' }}>
                  Shipment Rejection.
                </span>
              </h1>

              {/* Sub-headline */}
              <p className="text-base sm:text-lg font-medium leading-relaxed" style={{ color: '#475569' }}>
                NatureXpress automates your EUDR due diligence — from Indian farm
                GPS coordinates to EU submission-ready documents. In one dashboard.
              </p>

              {/* Pain-point bullets */}
              <ul className="space-y-3">
                {PAIN_POINTS.map((text, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <CheckCircle
                      size={18}
                      className="flex-shrink-0 mt-0.5"
                      style={{ color: '#1d4ed8' }}
                    />
                    <span className="text-sm sm:text-base font-medium" style={{ color: '#1e293b' }}>
                      {text}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-3 pt-1">
                {[
                  { icon: Lock,       label: 'AES-256 Encrypted' },
                  { icon: ShieldCheck, label: 'GDPR Compliant' },
                  { icon: FileCheck,   label: 'EU Reg. 2023/1115' },
                ].map((badge, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold"
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #bfdbfe',
                      color: '#1e40af',
                    }}
                  >
                    <badge.icon size={13} style={{ color: '#16a34a' }} />
                    {badge.label}
                  </div>
                ))}
              </div>

              {/* Stat counters — explicit inline styles, no Tailwind colour classes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {STATS.map((stat, i) => (
                  <div
                    key={i}
                    className="rounded-xl p-4"
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #bfdbfe',
                      boxShadow: '0 1px 4px rgba(59,130,246,0.08)',
                    }}
                  >
                    <div
                      className="text-2xl sm:text-3xl font-black"
                      style={{ color: '#1d4ed8' }}
                    >
                      {stat.value}
                    </div>
                    <div
                      className="text-xs font-semibold mt-1"
                      style={{ color: '#64748b' }}
                    >
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Social proof — fixed copy, no specific countries */}
              <p className="text-sm font-medium" style={{ color: '#64748b' }}>
                Trusted by Indian coffee, spice &amp; timber exporters{' '}
                <span style={{ color: '#1e40af', fontWeight: 600 }}>
                  shipping to the EU market.
                </span>
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          PERSONA STRIP
      ═══════════════════════════════════════════════════════════════════ */}
      <div
        className="border-y py-4 sm:py-5"
        style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <span
              className="text-xs font-black uppercase tracking-widest"
              style={{ color: '#94a3b8' }}
            >
              Built for
            </span>
            {[
              'EU Importers',
              'Indian Exporters',
              'Commodity Traders',
              'Due Diligence Officers',
            ].map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <CheckCircle size={15} style={{ color: '#16a34a' }} />
                <span className="text-sm font-bold" style={{ color: '#475569' }}>
                  {p}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════
          HOW IT WORKS
      ═══════════════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center mb-12 sm:mb-16">
            <p
              className="text-xs font-black uppercase tracking-widest mb-3"
              style={{ color: '#1d4ed8' }}
            >
              Simple 4-Step Process
            </p>
            <h2
              className="text-3xl sm:text-4xl font-black tracking-tight"
              style={{ color: '#0f172a' }}
            >
              From Farm Data to EU Submission
            </h2>
            <p className="mt-3 max-w-xl mx-auto font-medium" style={{ color: '#64748b' }}>
              No compliance expertise needed. Our platform guides you through every step.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} className="relative">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div
                    className="hidden lg:block absolute top-9 h-0.5 z-0"
                    style={{
                      left: 'calc(100% - 8px)',
                      width: '100%',
                      background: 'linear-gradient(to right, #bfdbfe, transparent)',
                    }}
                  />
                )}
                <div
                  className="relative z-10 rounded-2xl p-6 h-full transition-all hover:shadow-md"
                  style={{ border: '2px solid #f1f5f9', backgroundColor: '#ffffff' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = '#bfdbfe')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = '#f1f5f9')}
                >
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg mb-5"
                    style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }}
                  >
                    {item.step}
                  </div>
                  <h3 className="text-base font-black mb-2" style={{ color: '#0f172a' }}>
                    {item.title}
                  </h3>
                  <p className="text-sm font-medium leading-relaxed" style={{ color: '#64748b' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          COMPLIANCE URGENCY BAND
      ═══════════════════════════════════════════════════════════════════ */}
      <section
        id="compliance"
        className="py-12 sm:py-16 border-y-2"
        style={{ backgroundColor: '#fffbeb', borderColor: '#fcd34d' }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-5"
            style={{ backgroundColor: '#fef3c7', border: '1px solid #fcd34d', color: '#92400e' }}
          >
            <AlertTriangle size={13} />
            Regulatory Alert
          </div>
          <h2
            className="text-2xl sm:text-3xl font-black mb-4 tracking-tight"
            style={{ color: '#0f172a' }}
          >
            EU Enforcement Is Active.
            <br className="hidden sm:block" />
            Is Your Supply Chain Ready?
          </h2>
          <p className="font-medium max-w-2xl mx-auto leading-relaxed mb-8" style={{ color: '#475569' }}>
            EU Regulation 2023/1115 requires all operators placing coffee, cocoa, wood, soy,
            palm oil, and rubber on the EU market to submit geo-referenced Due Diligence Statements.
            Non-compliance risks{' '}
            <strong style={{ color: '#b45309' }}>
              shipment hold, market bans, and financial penalties.
            </strong>
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-3.5 rounded-xl font-black text-white flex items-center justify-center gap-2 transition-all"
              style={{ backgroundColor: '#1d4ed8' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e40af')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#1d4ed8')}
            >
              Start EUDR Assessment <ChevronRight size={18} />
            </button>
            <a
              href="mailto:support@eudr.naturexpress.in"
              className="px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
              style={{ border: '2px solid #cbd5e1', color: '#475569' }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#93c5fd';
                e.currentTarget.style.color = '#1d4ed8';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.color = '#475569';
              }}
            >
              Request a Demo
            </a>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          FEATURE GRID
      ═══════════════════════════════════════════════════════════════════ */}
      <section id="platform" className="py-16 sm:py-24" style={{ backgroundColor: '#f8fafc' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center mb-12 sm:mb-16">
            <p
              className="text-xs font-black uppercase tracking-widest mb-3"
              style={{ color: '#1d4ed8' }}
            >
              Full Platform
            </p>
            <h2
              className="text-3xl sm:text-4xl font-black tracking-tight"
              style={{ color: '#0f172a' }}
            >
              Everything You Need for EUDR
            </h2>
            <p className="mt-3 max-w-xl mx-auto font-medium" style={{ color: '#64748b' }}>
              One platform. Farm data to EU submission — no third-party tools needed.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="rounded-2xl p-6 sm:p-7 transition-all bg-white"
                style={{ border: '2px solid #f1f5f9' }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = '#bfdbfe';
                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(59,130,246,0.08)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = '#f1f5f9';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                  style={{ backgroundColor: feature.bg }}
                >
                  <feature.icon size={22} style={{ color: feature.accent }} />
                </div>
                <h3 className="text-base font-black mb-2" style={{ color: '#0f172a' }}>
                  {feature.title}
                </h3>
                <p className="text-sm font-medium leading-relaxed" style={{ color: '#64748b' }}>
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          BOTTOM CTA
      ═══════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16" style={{ backgroundColor: '#1d4ed8' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tight">
            Don&apos;t Risk Non-Compliance.
          </h2>
          <p className="font-medium mb-8 max-w-xl mx-auto" style={{ color: '#bfdbfe' }}>
            Join exporters who have made EUDR compliance fast, simple, and fully audit-ready.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 rounded-xl font-black text-base flex items-center justify-center gap-2 transition-all"
              style={{ backgroundColor: '#ffffff', color: '#1d4ed8' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#eff6ff')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#ffffff')}
            >
              Start Free Assessment <ArrowRight size={18} />
            </button>
            <a
              href="mailto:support@eudr.naturexpress.in"
              className="px-8 py-4 rounded-xl font-bold text-base text-white flex items-center justify-center gap-2 transition-all"
              style={{ border: '2px solid rgba(255,255,255,0.3)' }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              Contact Our Team
            </a>
          </div>
          <p className="text-sm font-semibold mt-6" style={{ color: '#93c5fd' }}>
            Free to start · No credit card required · Your data is never sold
          </p>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          FOOTER
      ═══════════════════════════════════════════════════════════════════ */}
      <footer style={{ backgroundColor: '#0f172a' }} className="pt-14 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12"
            style={{ borderBottom: '1px solid #1e293b' }}
          >
            {/* Brand */}
            <div className="sm:col-span-2 lg:col-span-2">
              <img
                src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png"
                alt="NatureXpress"
                className="h-9 w-auto mb-4 brightness-0 invert opacity-80"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                  const sib = e.currentTarget.nextElementSibling as HTMLElement;
                  if (sib) sib.classList.remove('hidden');
                }}
              />
              <span className="hidden text-xl font-black text-white">NatureXpress</span>
              <p className="text-sm leading-relaxed max-w-xs font-medium mt-2" style={{ color: '#94a3b8' }}>
                Enabling frictionless global trade through EUDR compliance intelligence.
              </p>
              <p className="text-xs mt-3 font-semibold" style={{ color: '#64748b' }}>
                Pratwi Solutions Private Limited (NatureXpress)
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                Bulandshahr, UP &amp; Indore, MP — India
              </p>
              <div className="flex flex-wrap gap-4 mt-5">
                {[
                  { icon: Lock,        label: 'AES-256 Encrypted' },
                  { icon: ShieldCheck, label: 'GDPR Compliant' },
                  { icon: Shield,      label: 'EU Reg. 2023/1115' },
                ].map((b, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: '#64748b' }}
                  >
                    <b.icon size={12} style={{ color: '#22c55e' }} />
                    {b.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Platform links */}
            <div>
              <h4
                className="text-xs font-black uppercase tracking-widest mb-5"
                style={{ color: '#e2e8f0' }}
              >
                Platform
              </h4>
              <ul className="space-y-3">
                {[
                  { label: 'Features',       href: '#platform' },
                  { label: 'How It Works',   href: '#how-it-works' },
                  { label: 'EUDR Compliance', href: '#compliance' },
                  { label: 'Request Demo',   href: 'mailto:support@eudr.naturexpress.in' },
                ].map((link, i) => (
                  <li key={i}>
                    <a
                      href={link.href}
                      className="text-sm font-semibold transition-colors"
                      style={{ color: '#64748b' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company links */}
            <div>
              <h4
                className="text-xs font-black uppercase tracking-widest mb-5"
                style={{ color: '#e2e8f0' }}
              >
                Company
              </h4>
              <ul className="space-y-3">
                {[
                  { label: 'Privacy Policy',     href: '/privacy' },
                  { label: 'Terms & Conditions', href: '/terms' },
                  { label: 'Support',            href: 'mailto:support@eudr.naturexpress.in' },
                  { label: 'Legal',              href: 'mailto:legal@eudr.naturexpress.in' },
                ].map((link, i) => (
                  <li key={i}>
                    <a
                      href={link.href}
                      className="text-sm font-semibold transition-colors"
                      style={{ color: '#64748b' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
              © {new Date().getFullYear()} Pratwi Solutions Private Limited. All Rights Reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#94a3b8' }}>
                <Lock size={11} style={{ color: '#22c55e' }} />
                Data encrypted end-to-end
              </span>
              <span style={{ color: '#475569' }}>·</span>
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#94a3b8' }}>
                <TrendingUp size={11} style={{ color: '#3b82f6' }} />
                Hosted on secure infrastructure
              </span>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}
