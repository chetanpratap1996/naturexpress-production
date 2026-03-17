'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  ArrowRight, CheckCircle, Globe, ShieldCheck, Satellite, FileText,
  TrendingUp, Menu, X, Loader2, AlertTriangle, Lock, FileCheck,
  MapPin, BarChart3, ChevronRight, Mail, Building2, Zap, Shield, Eye, EyeOff,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// Static data (unchanged)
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
  { icon: Satellite, accent: '#3b82f6', bg: '#eff6ff', title: 'Satellite Risk Detection', desc: 'Sentinel-2 monitoring verifies zero-deforestation per GPS plot — traceable back to the Dec 2020 cutoff with full audit evidence.' },
  { icon: MapPin,    accent: '#059669', bg: '#ecfdf5', title: 'Farm-to-Shipment Traceability', desc: 'Map individual farmers to final shipments. Manage GPS polygons, farmer IDs, and legality documentation in one dashboard.' },
  { icon: FileText,  accent: '#7c3aed', bg: '#f5f3ff', title: 'Auto DDS Engine', desc: 'Generate compliant Due Diligence Statements in minutes. Direct TRACES-NT XML export for seamless EU customs declarations.' },
  { icon: BarChart3, accent: '#d97706', bg: '#fffbeb', title: 'Compliance Analytics', desc: 'Real-time dashboard with compliance rates, risk scores, and shipment status — everything auditors need in one view.' },
  { icon: FileCheck, accent: '#e11d48', bg: '#fff1f2', title: 'GST Invoice Generation', desc: 'Automatic GST-compliant invoices with every compliance package. No separate billing tool required.' },
  { icon: Zap,       accent: '#0d9488', bg: '#f0fdfa', title: 'Bulk CSV Upload', desc: 'Upload hundreds of farmer records in one file. Our engine validates, geo-codes, and runs satellite checks automatically.' },
];

const HOW_IT_WORKS = [
  { step: '01', title: 'Upload Farmer Data',      desc: 'Import supplier and farmer GPS data via CSV or Excel. Every coordinate validated instantly.' },
  { step: '02', title: 'Satellite Verification',  desc: 'Each farm plot cross-checked against global deforestation databases. Risk flags raised automatically.' },
  { step: '03', title: 'Generate DDS + XML',      desc: 'One click generates your Due Diligence Statement and TRACES NT XML, ready for EU submission.' },
  { step: '04', title: 'Submit + Stay Compliant', desc: 'Download your compliance package, submit to EU customs, and track regulatory updates from your dashboard.' },
];

// ─────────────────────────────────────────────────────────────────────────────
// Login / Signup Card
// ─────────────────────────────────────────────────────────────────────────────

function AuthCard() {
  const router = useRouter();
  const { login, signup, user, loading } = useApp();

  const [mode, setMode]               = useState<'login' | 'signup'>('login');
  const [email, setEmail]             = useState('');
  const [password, setPassword]       = useState('');
  const [company, setCompany]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError]     = useState('');
  const [successMsg, setSuccessMsg]   = useState('');

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');

    // Validation
    if (!email.trim() || !password.trim()) {
      setFormError('Email and password are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'signup' && !company.trim()) {
      setFormError('Company name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        router.push('/dashboard');
      } else {
        await signup(email, password, company);
        setSuccessMsg('Account created! Check your email to confirm, then log in.');
        setMode('login');
        setPassword('');
      }
    } catch (err: any) {
      setFormError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="login-card"
      className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-8 w-full max-w-md mx-auto"
    >
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-black" style={{ color: '#0f172a' }}>
          {mode === 'login' ? 'Access Your Dashboard' : 'Create Your Account'}
        </h2>
        <p className="text-sm mt-1" style={{ color: '#64748b' }}>
          {mode === 'login'
            ? 'Sign in to your NatureXpress compliance portal'
            : 'Start your free EUDR compliance journey'}
        </p>
      </div>

      {/* Mode toggle */}
      <div className="flex rounded-lg overflow-hidden border border-gray-200 mb-6">
        {(['login', 'signup'] as const).map(m => (
          <button
            key={m}
            type="button"
            onClick={() => { setMode(m); setFormError(''); setSuccessMsg(''); }}
            className="flex-1 py-2 text-sm font-bold transition-all"
            style={{
              backgroundColor: mode === m ? '#1d4ed8' : '#f8fafc',
              color: mode === m ? '#ffffff' : '#64748b',
            }}
          >
            {m === 'login' ? 'Log In' : 'Sign Up'}
          </button>
        ))}
      </div>

      {/* Error / success */}
      {formError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-center gap-2">
          <AlertTriangle size={15} />
          {formError}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3 bg-green-50 border border-green-100 text-green-700 text-sm rounded-lg flex items-center gap-2">
          <CheckCircle size={15} />
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Company name — signup only */}
        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#64748b' }}>
              Company Name
            </label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                required
                disabled={isSubmitting}
                className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all disabled:bg-gray-50 text-sm"
                placeholder="Your Legal Company Name"
                value={company}
                onChange={e => setCompany(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#64748b' }}>
            Work Email
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="email"
              required
              disabled={isSubmitting}
              className="w-full pl-9 pr-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all disabled:bg-gray-50 text-sm"
              placeholder="you@company.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#64748b' }}>
            Password
          </label>
          <div className="relative">
            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              disabled={isSubmitting}
              className="w-full pl-9 pr-10 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all disabled:bg-gray-50 text-sm"
              placeholder={mode === 'signup' ? 'Min. 8 characters' : 'Your password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 font-black rounded-lg text-white flex items-center justify-center gap-2 transition-all disabled:opacity-70"
          style={{ backgroundColor: '#1d4ed8' }}
          onMouseEnter={e => { if (!isSubmitting) e.currentTarget.style.backgroundColor = '#1e40af'; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#1d4ed8'; }}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              {mode === 'login' ? 'Signing in…' : 'Creating account…'}
            </>
          ) : (
            <>
              {mode === 'login' ? 'Access Dashboard' : 'Create Free Account'}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </form>

      <p className="text-xs text-center text-gray-400 mt-5">
        🔒 AES-256 encrypted · GDPR compliant · Data never sold
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Landing Page — all interactive UI lives here (client component)
// ─────────────────────────────────────────────────────────────────────────────

export default function LandingClient() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen]       = useState(false);
  const [activePersona, setActivePersona]         = useState<'Exporter' | 'Importer' | 'Trader'>('Exporter');
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace('/dashboard');
      } else {
        setIsCheckingSession(false);
      }
    }
  }, [user, loading, router]);

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-blue-700 animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">

      {/* ── NAV ─────────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <img
                src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png"
                alt="NatureXpress"
                className="h-8 w-auto"
                onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
              />
              <span className="font-black text-lg" style={{ color: '#0f172a' }}>NatureXpress</span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              {['Platform', 'How It Works', 'Compliance'].map(item => (
                <a
                  key={item}
                  href={`#${item.toLowerCase().replace(' ', '-')}`}
                  className="text-sm font-semibold transition-colors"
                  style={{ color: '#334155' }}
                >
                  {item}
                </a>
              ))}
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
                className="text-sm font-bold transition-colors px-4 py-2"
                style={{ color: '#334155' }}
              >
                Log In
              </button>
              <button
                onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
                className="text-sm font-black text-white px-5 py-2 rounded-lg transition-all flex items-center gap-1.5"
                style={{ backgroundColor: '#1d4ed8' }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e40af')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#1d4ed8')}
              >
                Start Free <ArrowRight size={15} />
              </button>
            </div>
            <button
              className="md:hidden p-2 rounded-lg text-slate-600"
              onClick={() => setMobileMenuOpen(v => !v)}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-3">
            {['Platform', 'How It Works', 'Compliance'].map(item => (
              <a key={item} href={`#${item.toLowerCase().replace(' ', '-')}`} className="block text-sm font-semibold text-slate-700 py-1">
                {item}
              </a>
            ))}
            <button
              onClick={() => { document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' }); setMobileMenuOpen(false); }}
              className="w-full text-sm font-black text-white py-3 rounded-lg"
              style={{ backgroundColor: '#1d4ed8' }}
            >
              Start Free
            </button>
          </div>
        )}
      </nav>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section className="py-16 sm:py-20" style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-6" style={{ backgroundColor: '#dbeafe', color: '#1d4ed8' }}>
                <Shield size={12} /> EU Regulation 2023/1115 Compliant
              </div>
              <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight mb-5" style={{ color: '#0f172a' }}>
                EUDR Compliance,<br />
                <span style={{ color: '#1d4ed8' }}>Automated.</span>
              </h1>
              <p className="text-lg font-medium leading-relaxed mb-8 max-w-lg" style={{ color: '#334155' }}>
                Satellite-verified due diligence for coffee, cocoa, and timber exporters. Generate compliant DDS statements and TRACES XML in minutes.
              </p>
              <ul className="space-y-3 mb-8">
                {PAIN_POINTS.map((point, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm font-semibold" style={{ color: '#1e293b' }}>
                    <CheckCircle size={16} style={{ color: '#22c55e', flexShrink: 0 }} />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="flex gap-3">
                <button
                  onClick={() => document.getElementById('login-card')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-6 py-3 text-sm font-black text-white rounded-xl flex items-center gap-2 transition-all"
                  style={{ backgroundColor: '#1d4ed8' }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1e40af')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#1d4ed8')}
                >
                  Start Free <ArrowRight size={16} />
                </button>
                <a
                  href="mailto:support@eudr.naturexpress.in"
                  className="px-6 py-3 text-sm font-bold text-slate-700 rounded-xl border-2 border-slate-200 hover:border-slate-300 transition-all"
                >
                  Request Demo
                </a>
              </div>
            </div>
            {/* Auth card in hero */}
            <div className="lg:flex lg:justify-end">
              <AuthCard />
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS ───────────────────────────────────────────────────────────── */}
      <section className="py-12 border-y border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {STATS.map((stat, i) => (
            <div key={i}>
              <div className="text-3xl font-black" style={{ color: '#0f172a' }}>{stat.value}</div>
              <div className="text-xs font-semibold mt-1 uppercase tracking-wider" style={{ color: '#475569' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES ────────────────────────────────────────────────────────── */}
      <section id="platform" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3" style={{ color: '#0f172a' }}>
              Everything You Need for EUDR Compliance
            </h2>
            <p className="font-medium max-w-2xl mx-auto" style={{ color: '#475569' }}>
              One platform. Full traceability from farm to EU customs.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="rounded-2xl p-6 sm:p-7 transition-all bg-white"
                style={{ border: '2px solid #f1f5f9' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#bfdbfe'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(59,130,246,0.08)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#f1f5f9'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-5" style={{ backgroundColor: feature.bg }}>
                  <feature.icon size={22} style={{ color: feature.accent }} />
                </div>
                <h3 className="text-base font-black mb-2" style={{ color: '#0f172a' }}>{feature.title}</h3>
                <p className="text-sm font-medium leading-relaxed" style={{ color: '#475569' }}>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-16 sm:py-20" style={{ backgroundColor: '#f8fafc' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3" style={{ color: '#0f172a' }}>
              How It Works
            </h2>
            <p className="font-medium" style={{ color: '#475569' }}>From data upload to EU submission in 4 steps.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="text-3xl font-black mb-3" style={{ color: '#1d4ed8' }}>{step.step}</div>
                <h3 className="text-sm font-black mb-2" style={{ color: '#0f172a' }}>{step.title}</h3>
                <p className="text-xs font-medium leading-relaxed" style={{ color: '#475569' }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ──────────────────────────────────────────────────────── */}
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
              className="px-8 py-4 rounded-xl font-black text-base flex items-center justify-center gap-2 transition-all bg-white"
              style={{ color: '#1d4ed8' }}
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
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer style={{ backgroundColor: '#0f172a' }} className="pt-14 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12" style={{ borderBottom: '1px solid #1e293b' }}>
            <div className="sm:col-span-2 lg:col-span-2">
              <img
                src="https://naturexpress.in/wp-content/uploads/2025/07/Untitled-design-12-1.png"
                alt="NatureXpress"
                className="h-9 w-auto mb-4 brightness-0 invert opacity-80"
                onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
              />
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
                  { icon: Lock, label: 'AES-256 Encrypted' },
                  { icon: ShieldCheck, label: 'GDPR Compliant' },
                  { icon: Shield, label: 'EU Reg. 2023/1115' },
                ].map((b, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#64748b' }}>
                    <b.icon size={12} style={{ color: '#22c55e' }} />
                    {b.label}
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-widest mb-5" style={{ color: '#e2e8f0' }}>Platform</h4>
              <ul className="space-y-3">
                {[
                  { label: 'Features', href: '#platform' },
                  { label: 'How It Works', href: '#how-it-works' },
                  { label: 'EUDR Compliance', href: '#compliance' },
                  { label: 'Request Demo', href: 'mailto:support@eudr.naturexpress.in' },
                ].map((link, i) => (
                  <li key={i}>
                    <a href={link.href} className="text-sm font-semibold transition-colors" style={{ color: '#64748b' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                    >{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-widest mb-5" style={{ color: '#e2e8f0' }}>Company</h4>
              <ul className="space-y-3">
                {[
                  { label: 'Privacy Policy', href: '/privacy' },
                  { label: 'Terms & Conditions', href: '/terms' },
                  { label: 'Support', href: 'mailto:support@eudr.naturexpress.in' },
                  { label: 'Legal', href: 'mailto:legal@eudr.naturexpress.in' },
                ].map((link, i) => (
                  <li key={i}>
                    <a href={link.href} className="text-sm font-semibold transition-colors" style={{ color: '#64748b' }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                    >{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
              © {new Date().getFullYear()} Pratwi Solutions Private Limited. All Rights Reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#94a3b8' }}>
                <Lock size={11} style={{ color: '#22c55e' }} /> Data encrypted end-to-end
              </span>
              <span style={{ color: '#475569' }}>·</span>
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#94a3b8' }}>
                <TrendingUp size={11} style={{ color: '#3b82f6' }} /> Hosted on secure infrastructure
              </span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
