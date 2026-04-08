'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import Image from 'next/image';
import { motion, useInView, AnimatePresence } from 'motion/react';
import Footer from '@/components/Footer';

// ─── Supabase ─────────────────────────────────────────────────────────────────
function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ─── Layout escape ────────────────────────────────────────────────────────────
const ESCAPE: React.CSSProperties = {
  position: 'relative',
  marginLeft: 'var(--nx-ml,0px)',
  marginTop: 'var(--nx-mt,0px)',
  width: 'var(--nx-w,100%)',
  minHeight: '100vh',
  fontFamily: "'Outfit','Inter',system-ui,sans-serif",
  overflowX: 'hidden',
  background: '#020b18',
};

// ─── Announcement messages ────────────────────────────────────────────────────
const ANNOUNCE_MSGS = [
  { text: '🚨 340+ Indian coffee shipments rejected in Q1 2026 — EU customs blocks entries without a verified DDS.', link: '/signup', linkText: 'Get compliant free →' },
  { text: '✅ 1,200+ farmers verified · 98.6% compliance rate · 48h turnaround', link: '/signup', linkText: 'Start free →' },
  { text: '🛡️ Satellite-verified DDS · TRACES NT ready · EU Reg. 2023/1115 compliant', link: '/signup', linkText: 'Learn more →' },
];

// ─── All keyframe CSS + responsive classes — injected once ────────────────────
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700&display=optional');

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }

@media (max-width:1023px){:root{--nx-mt:-56px;--nx-ml:0px;--nx-w:100vw}}
@media (min-width:1024px){:root{--nx-mt:0px;--nx-ml:-220px;--nx-w:calc(100% + 220px)}}

@keyframes nx-float {
  0%,100% { transform: translateY(0px); }
  50%      { transform: translateY(-8px); }
}
@keyframes nx-sat-pulse {
  0%,100% { transform: scale(1); opacity: 1; }
  50%     { transform: scale(1.4); opacity: 0.5; }
}
@keyframes nx-progress-fill {
  from { width: 0%; }
  to   { width: 96%; }
}
@keyframes nx-marquee {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}
@keyframes nx-bar-pulse {
  0%,100% { transform: scale(1); opacity: 1; }
  50%     { transform: scale(1.3); opacity: 0.6; }
}
@keyframes nx-shimmer {
  0%   { background-position: -200% center; }
  100% { background-position:  200% center; }
}
@keyframes nx-spin { to { transform: rotate(360deg); } }
@keyframes nx-pulse {
  0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.55); }
  50%      { box-shadow: 0 0 0 8px rgba(239,68,68,0); }
}
@keyframes nx-blob-1 {
  0%,100% { transform: translate(0,0) scale(1); }
  33%     { transform: translate(-48px,36px) scale(1.07); }
  66%     { transform: translate(28px,-22px) scale(0.94); }
}
@keyframes nx-blob-2 {
  0%,100% { transform: translate(0,0) scale(1); }
  40%     { transform: translate(52px,-44px) scale(1.09); }
  75%     { transform: translate(-32px,26px) scale(0.93); }
}
@keyframes nx-pain-cycle {
  0%    { opacity: 0; }
  6.67% { opacity: 1; }
  33.3% { opacity: 1; }
  40%   { opacity: 0; }
  100%  { opacity: 0; }
}
@keyframes nx-star-flicker {
  0%,100% { opacity: 0.2; }
  50%     { opacity: 0.9; }
}
@keyframes nx-pro-border {
  0%,100% { box-shadow: 0 0 0 2px rgba(59,130,246,0.4), 0 20px 64px rgba(26,86,219,0.25); }
  50%     { box-shadow: 0 0 0 2px rgba(139,92,246,0.7), 0 20px 64px rgba(139,92,246,0.35); }
}
@keyframes nx-cta-glow {
  0%,100% { box-shadow: 0 0 32px rgba(26,86,219,0.5); }
  50%     { box-shadow: 0 0 56px rgba(26,86,219,0.9), 0 0 80px rgba(59,130,246,0.4); }
}

/* Scroll reveal */
.nx-reveal   { opacity:0; transform:translateY(24px); transition:opacity 0.65s ease,transform 0.65s ease; }
.nx-revealed { opacity:1; transform:none; }

/* Navbar visibility */
.nx-desk { display:flex !important; }
.nx-mob  { display:none !important; }
.nx-conn { display:block; }

/* Pro pricing card animated glow border */
.nx-pro-card { animation: nx-pro-border 3s ease-in-out infinite; }

/* CTA pulsing glow */
.nx-cta-btn { animation: nx-cta-glow 2.5s ease-in-out infinite; }

@media (max-width:1023px) {
  .nx-desk             { display:none !important; }
  .nx-mob              { display:flex !important; }
  .nx-hero-grid        { grid-template-columns:1fr !important; }
  .nx-hero-card        { margin-top:32px; width:100%; }
  .nx-conn             { display:none !important; }
  .nx-steps            { grid-template-columns:1fr 1fr !important; gap:28px !important; }
  .nx-pricing          { grid-template-columns:1fr !important; max-width:440px !important; }
  .nx-mock-sidebar     { display:none !important; }
  .nx-mock-kpis        { grid-template-columns:1fr 1fr !important; }
  .nx-testimonials-grid{ grid-template-columns:1fr 1fr !important; }
  .nx-stat-grid        { grid-template-columns:1fr 1fr !important; }
}
@media (max-width:767px) {
  .nx-two-col           { grid-template-columns:1fr !important; }
  .nx-feature-grid      { grid-template-columns:1fr !important; }
  .nx-steps             { grid-template-columns:1fr !important; }
  .nx-mock-kpis         { grid-template-columns:1fr 1fr !important; }
  .nx-testimonials-grid { grid-template-columns:1fr !important; }
  .nx-stat-grid         { grid-template-columns:1fr 1fr !important; }
  .nx-pain-rotator span { white-space: normal !important; }
  .nx-floating-badge    { display:none !important; }
}
@media (max-width:480px) {
  .nx-hero-h1  { font-size: 1.9rem !important; }
  .nx-hero-sub { font-size: 0.9rem !important; }
}
`;

// ─── SVG Icon library ─────────────────────────────────────────────────────────
const Icon = {
  Satellite: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
    </svg>
  ),
  Map: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>
    </svg>
  ),
  FileCheck: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/>
    </svg>
  ),
  Brain: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-1.66Z"/>
      <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-4.44-1.66Z"/>
    </svg>
  ),
  BarChart: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  ),
  Upload: () => (
    <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Lock: () => (
    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
  ),
  Shield: () => (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  ),
  Arrow: () => (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7"/>
    </svg>
  ),
  Mail: () => (
    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  Key: () => (
    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>
  ),
  Menu: () => (
    <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16"/>
    </svg>
  ),
  X: () => (
    <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M18 6L6 18M6 6l12 12"/>
    </svg>
  ),
  Spin: ({ size = 16, color = '#fff' }: { size?: number; color?: string }) => (
    <div style={{ width: size, height: size, border: `2px solid ${color}40`, borderTopColor: color, borderRadius: '50%', animation: 'nx-spin .7s linear infinite', flexShrink: 0 }} />
  ),
  StepUpload: () => (
    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  StepSatellite: () => (
    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 7.76a6 6 0 0 0 0 8.49"/><path d="M20.48 3.52a12 12 0 0 1 0 16.97"/><path d="M3.52 3.52a12 12 0 0 0 0 16.97"/>
    </svg>
  ),
  StepDocument: () => (
    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/>
    </svg>
  ),
  StepShield: () => (
    <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>
    </svg>
  ),
};

// ─── useIsMobile ──────────────────────────────────────────────────────────────
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return isMobile;
}

// ─── useCounter — animates 0 → target on scroll-into-view ─────────────────────
function useCounter(target: number, duration: number = 1500) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref as React.RefObject<HTMLElement>, { once: true });
  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = target / (duration / 16);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, target, duration]);
  return { count, ref };
}

// ─── Animated counter component (for hero / inline use) ───────────────────────
function Counter({
  to,
  from: fromProp,
  suffix = '',
  decimals = 0,
  duration = 1400,
}: {
  to: number;
  from?: number;
  suffix?: string;
  decimals?: number;
  duration?: number;
}) {
  const [val, setVal] = useState(to);
  const ref = useRef<HTMLSpanElement>(null);
  const fired = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const from = fromProp !== undefined
      ? fromProp
      : decimals > 0
        ? parseFloat((to * 0.9).toFixed(decimals))
        : Math.floor(to * 0.88);
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !fired.current) {
        fired.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const ease = 1 - Math.pow(1 - t, 4);
          setVal(parseFloat((from + ease * (to - from)).toFixed(decimals)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [to, fromProp, decimals, duration]);
  return <span ref={ref}>{decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-IN')}{suffix}</span>;
}

// ─── FAQ accordion ────────────────────────────────────────────────────────────
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16, fontFamily: 'inherit' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0', lineHeight: 1.4 }}>{q}</span>
        <span style={{ width: 24, height: 24, borderRadius: '50%', background: open ? '#1a56db' : 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s', color: open ? '#fff' : '#64748b', fontSize: 18, lineHeight: 1, transform: open ? 'rotate(45deg)' : 'none' }}>+</span>
      </button>
      <div style={{ maxHeight: open ? 500 : 0, overflow: 'hidden', transition: 'max-height 0.35s cubic-bezier(0.4,0,0.2,1)' }}>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: '#94a3b8', lineHeight: 1.8, paddingRight: 32 }}>{a}</p>
      </div>
    </div>
  );
}

// ─── Hero auth card — inline Supabase auth ────────────────────────────────────
function HeroAuthCard({ prefillEmail }: { prefillEmail: string }) {
  const [tab, setTab] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (prefillEmail && !email) setEmail(prefillEmail); }, [prefillEmail, email]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Please enter email and password'); return; }
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      if (tab === 'login') {
        const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
      } else {
        const { error: err } = await sb.auth.signUp({ email: email.trim(), password });
        if (err) throw err;
      }
      window.location.replace('/dashboard');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Authentication failed';
      setError(msg.includes('Invalid login') || msg.includes('invalid') ? 'Incorrect email or password' : msg);
    } finally { setLoading(false); }
  }

  const fieldStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 10, padding: '11px 14px', transition: 'border-color 0.15s' };
  const inputStyle: React.CSSProperties = { flex: 1, background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: 13, minWidth: 0, fontFamily: 'inherit' };

  return (
    <div style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(28px)', WebkitBackdropFilter: 'blur(28px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 22, padding: 28, boxShadow: '0 40px 90px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06) inset' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22 }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 12px rgba(26,86,219,0.4)' }}>
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l9 4.5v11L12 22 3 17.5v-11z"/><path d="M12 22v-9"/><path d="M12 13l9-4.5"/><path d="M12 13L3 8.5"/></svg>
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>Stop the next rejection.</p>
          <p style={{ margin: 0, fontSize: 11, color: '#93c5fd', marginTop: 2 }}>Get your DDS in 48 hours.</p>
        </div>
      </div>

      <div style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: 3, marginBottom: 20, gap: 3 }}>
        {(['login', 'signup'] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setError(null); }}
            style={{ flex: 1, padding: '9px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', transition: 'all 0.2s', background: tab === t ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: tab === t ? '#fff' : '#93c5fd', boxShadow: tab === t ? '0 2px 12px rgba(26,86,219,0.45)' : 'none' }}>
            {t === 'login' ? 'Log In' : 'Start Free — No Card Needed'}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#fca5a5', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 7 }}>
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {error}
        </div>
      )}

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#7dd3fc', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 7 }}>Work Email</label>
          <div style={fieldStyle}>
            <span style={{ color: '#60a5fa', flexShrink: 0 }}><Icon.Mail /></span>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" style={inputStyle} />
          </div>
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
            <label style={{ fontSize: 10, fontWeight: 700, color: '#7dd3fc', textTransform: 'uppercase', letterSpacing: '0.09em' }}>Password</label>
            {tab === 'login' && <a href="/login" style={{ fontSize: 11, color: '#60a5fa', textDecoration: 'none' }}>Forgot?</a>}
          </div>
          <div style={fieldStyle}>
            <span style={{ color: '#60a5fa', flexShrink: 0 }}><Icon.Key /></span>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inputStyle} />
          </div>
        </div>
        <button type="submit" disabled={loading}
          style={{ padding: '13px', width: '100%', background: loading ? '#94a3b8' : tab === 'signup' ? '#22c55e' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: tab === 'signup' && !loading ? '#0a0a0a' : '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: tab === 'signup' && !loading ? '0 4px 20px rgba(34,197,94,0.35)' : '0 4px 20px rgba(26,86,219,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 2, transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}
          onMouseEnter={e => { if (!loading) { const el = e.currentTarget; el.style.transform = 'scale(1.02)'; el.style.boxShadow = tab === 'signup' ? '0 0 24px rgba(34,197,94,0.4)' : '0 8px 28px rgba(26,86,219,0.65)'; } }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.boxShadow = tab === 'signup' && !loading ? '0 4px 20px rgba(34,197,94,0.35)' : '0 4px 20px rgba(26,86,219,0.5)'; }}>
          {loading ? <><Icon.Spin color={tab === 'signup' ? '#0a0a0a' : '#fff'} /> Processing…</> : tab === 'login' ? 'Access Dashboard →' : 'Generate My DDS Free →'}
        </button>
      </form>

      <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
        {[{ icon: <Icon.Shield />, text: 'AES-256' }, { icon: <Icon.Shield />, text: 'GDPR' }, { icon: <Icon.Shield />, text: 'Data never sold' }].map(t => (
          <span key={t.text} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#60a5fa', fontWeight: 500 }}>{t.icon} {t.text}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Satellite / Dashboard Card ───────────────────────────────────────────────
function SatelliteCard() {
  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, marginBottom: 12, animation: 'nx-float 4s ease-in-out infinite', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'nx-sat-pulse 2s ease-in-out infinite' }} />
          <span style={{ fontSize: 13, color: '#fff', fontWeight: 700, fontFamily: 'Outfit,sans-serif' }}>Satellite Verification</span>
        </div>
        <span style={{ fontSize: 10, color: '#4ade80', fontWeight: 700, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.25)', borderRadius: 6, padding: '2px 8px', fontFamily: 'Inter,sans-serif' }}>Live</span>
      </div>

      {/* Farm map */}
      <div style={{ background: '#0a1628', borderRadius: 10, height: 110, position: 'relative', overflow: 'hidden', marginBottom: 14, border: '1px solid rgba(34,197,94,0.12)' }}>
        <svg width="100%" height="110" style={{ position: 'absolute', inset: 0 }} preserveAspectRatio="none">
          <line x1="0" y1="37" x2="100%" y2="37" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
          <line x1="0" y1="73" x2="100%" y2="73" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
          <line x1="33%" y1="0" x2="33%" y2="100%" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
          <line x1="66%" y1="0" x2="66%" y2="100%" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
          <polygon points="22,12 82,8 100,42 64,60 20,50" fill="rgba(34,197,94,0.28)" stroke="rgba(34,197,94,0.85)" strokeWidth="1.5"/>
          <polygon points="98,9 154,13 168,46 132,62 94,46" fill="rgba(34,197,94,0.22)" stroke="rgba(34,197,94,0.7)" strokeWidth="1.5"/>
          <polygon points="166,14 218,6 232,40 204,58 162,48" fill="rgba(34,197,94,0.32)" stroke="rgba(34,197,94,0.9)" strokeWidth="1.5"/>
          <polygon points="38,65 88,60 102,90 74,103 34,96" fill="rgba(34,197,94,0.2)" stroke="rgba(34,197,94,0.65)" strokeWidth="1.5"/>
          <polygon points="110,62 162,57 176,88 150,100 106,95" fill="rgba(34,197,94,0.26)" stroke="rgba(34,197,94,0.75)" strokeWidth="1.5"/>
          <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(34,197,94,0.15)" strokeWidth="1.5" strokeDasharray="4,6"/>
        </svg>
        <div style={{ position: 'absolute', bottom: 7, left: 9, display: 'flex', alignItems: 'center', gap: 5 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', animation: 'nx-sat-pulse 2s ease-in-out infinite' }} />
          <span style={{ fontSize: 9, color: '#22c55e', fontWeight: 700, letterSpacing: '0.05em', fontFamily: 'Inter,sans-serif' }}>Live scan</span>
        </div>
        <div style={{ position: 'absolute', top: 7, right: 7, background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 5, padding: '2px 6px', fontSize: 9, color: '#4ade80', fontWeight: 700, fontFamily: 'Inter,sans-serif' }}>Sentinel-2</div>
      </div>

      {/* Progress */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter,sans-serif' }}>847 / 847 farms checked</span>
          <span style={{ fontSize: 10, color: '#22c55e', fontWeight: 700, fontFamily: 'Inter,sans-serif' }}>96%</span>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 4, height: 5, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'linear-gradient(90deg,#16a34a,#22c55e)', borderRadius: 4, animation: 'nx-progress-fill 1.5s ease-out 0.5s both' }} />
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {[
          { icon: '🛰', label: 'Deforestation risk', val: '2 flagged', color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.25)' },
          { icon: '✓', label: 'Dec 2020 baseline', val: 'Verified', color: '#4ade80', bg: 'rgba(74,222,128,0.12)', border: 'rgba(74,222,128,0.25)' },
          { icon: '📊', label: 'Compliance score', val: '96%', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.25)' },
        ].map(s => (
          <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter,sans-serif' }}>{s.icon} {s.label}</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: s.color, background: s.bg, border: `1px solid ${s.border}`, borderRadius: 5, padding: '2px 7px', fontFamily: 'Inter,sans-serif' }}>{s.val}</span>
          </div>
        ))}
      </div>

      {/* DDS pill */}
      <div style={{ marginTop: 12, padding: '8px 12px', background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, color: '#4ade80', fontWeight: 600, fontFamily: 'Inter,sans-serif' }}>SHP-2024-012 · Hamburg</span>
        <span style={{ fontSize: 10, color: '#4ade80', fontWeight: 700, background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 100, padding: '2px 8px', fontFamily: 'Inter,sans-serif' }}>DDS Ready ✓</span>
      </div>
    </div>
  );
}

// ─── Feature icon container ───────────────────────────────────────────────────
function FeatureIcon({ icon, bg, color }: { icon: React.ReactNode; bg: string; color: string }) {
  return (
    <div style={{ width: 52, height: 52, background: bg, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', color, marginBottom: 18, boxShadow: `0 2px 12px ${bg}80` }}>
      {icon}
    </div>
  );
}

// ─── Stat card with animated counter ─────────────────────────────────────────
function StatCard({ target = 0, suffix = '', label, color, value }: { target?: number; suffix?: string; label: string; color: string; value?: string }) {
  const { count, ref } = useCounter(target, 1500);
  const display = value ?? `${count.toLocaleString('en-IN')}${suffix}`;
  return (
    <div ref={ref} style={{ textAlign: 'center', padding: '40px 24px', background: '#020b18', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 80% 80% at 50% 120%, ${color}10, transparent)`, pointerEvents: 'none' }} />
      <div style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(32px,4vw,48px)', fontWeight: 900, color, letterSpacing: '-0.03em', lineHeight: 1, marginBottom: 8, position: 'relative' }}>{display}</div>
      <div style={{ fontSize: 12, color: '#475569', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'Inter,sans-serif', position: 'relative' }}>{label}</div>
    </div>
  );
}

// ─── Static starfield positions (deterministic, no hydration mismatch) ────────
const STARS: Array<{ left: string; top: string; size: number; delay: string; dur: string }> = Array.from({ length: 50 }, (_, i) => ({
  left: `${((i * 37 + 13) % 97)}%`,
  top:  `${((i * 61 + 7)  % 95)}%`,
  size: (i % 3) + 1,
  delay: `${((i * 0.3) % 5).toFixed(1)}s`,
  dur:   `${2 + (i % 3)}s`,
}));

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function LandingClient() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [announceIdx, setAnnounceIdx] = useState(0);
  const [announceFade, setAnnounceFade] = useState(true);
  const isMobile = useIsMobile();

  // Scroll-trigger refs for sections that need JS-based inView (mockup badges)
  const mockRef = useRef<HTMLDivElement>(null);
  const mockInView = useInView(mockRef as React.RefObject<HTMLElement>, { once: true, margin: '-100px' });

  // Redirect already-logged-in users
  useEffect(() => {
    getSupabase().auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.replace('/dashboard');
    });
  }, []);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  // Announcement rotation
  useEffect(() => {
    const timer = setInterval(() => {
      setAnnounceFade(false);
      setTimeout(() => {
        setAnnounceIdx(i => (i + 1) % ANNOUNCE_MSGS.length);
        setAnnounceFade(true);
      }, 400);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Scroll reveal for legacy nx-reveal elements
  useEffect(() => {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          (e.target as HTMLElement).classList.add('nx-revealed');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    const timer = setTimeout(() => {
      document.querySelectorAll('.nx-reveal').forEach(el => obs.observe(el));
    }, 100);
    return () => { clearTimeout(timer); obs.disconnect(); };
  }, []);

  // How It Works step entrance
  useEffect(() => {
    const steps = document.querySelectorAll('.nx-step-item');
    if (!steps.length) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement;
          const idx = parseInt(el.getAttribute('data-step-idx') || '0', 10);
          setTimeout(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }, idx * 150);
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.2 });
    const timer = setTimeout(() => steps.forEach(el => obs.observe(el)), 120);
    return () => { clearTimeout(timer); obs.disconnect(); };
  }, []);

  const goSignup = useCallback(() => {
    router.push(email.trim() ? `/signup?email=${encodeURIComponent(email.trim())}` : '/signup');
  }, [email, router]);

  const NAV = [
    { label: 'Platform',     href: '#platform' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing',      href: '/pricing' },
    { label: 'FAQ',          href: '#faq' },
  ];

  const currentAnnounce = ANNOUNCE_MSGS[announceIdx];

  return (
    <div style={ESCAPE}>
      {/* All keyframe CSS + responsive utilities */}
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />

      {/* ══════════════════════════════════════════════════════
          ANNOUNCEMENT BAR
      ══════════════════════════════════════════════════════ */}
      <div style={{ background: 'linear-gradient(90deg,#7f1d1d,#991b1b,#b91c1c)', padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', textAlign: 'center', minHeight: 40, position: 'relative', overflow: 'hidden' }}>
        <svg width="14" height="14" fill="#fca5a5" viewBox="0 0 24 24" style={{ flexShrink: 0 }}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13" stroke="#fca5a5" strokeWidth="2"/><line x1="12" y1="17" x2="12.01" y2="17" stroke="#fca5a5" strokeWidth="2"/></svg>
        <p style={{ margin: 0, fontSize: 12, color: '#fff', fontWeight: 500, lineHeight: 1.5, fontFamily: 'inherit', opacity: announceFade ? 1 : 0, transition: 'opacity 0.4s ease' }}>
          <strong>{currentAnnounce.text}</strong>{' '}
          <a href={currentAnnounce.link} style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'underline' }}>{currentAnnounce.linkText}</a>
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════
          NAVBAR
      ══════════════════════════════════════════════════════ */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 200, height: 64, display: 'flex', alignItems: 'center', padding: '0 clamp(16px,4vw,48px)', background: scrolled ? 'rgba(2,11,24,0.95)' : 'rgba(2,11,24,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: scrolled ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(255,255,255,0.04)', boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.4)' : 'none', transition: 'all 0.3s ease' }}>
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo */}
          <a href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <Image src="/images/naturexpress-eudr-logo.png" alt="NatureXpress EUDR" width={148} height={36} priority style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
          </a>

          {/* Desktop nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }} className="nx-desk">
            {NAV.map(l => (
              <a key={l.label} href={l.href}
                style={{ fontSize: 14, fontWeight: 500, color: 'rgba(255,255,255,0.7)', textDecoration: 'none', transition: 'color 0.15s', letterSpacing: '-0.01em' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.7)'; }}>
                {l.label}
              </a>
            ))}
          </div>

          {/* Desktop CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="nx-desk">
            <a href="/login"
              style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.8)', textDecoration: 'none', padding: '8px 18px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', transition: 'all 0.15s' }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(255,255,255,0.08)'; el.style.borderColor = 'rgba(255,255,255,0.2)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(255,255,255,0.04)'; el.style.borderColor = 'rgba(255,255,255,0.12)'; }}>
              Log In
            </a>
            <a href="/signup"
              style={{ fontSize: 13, fontWeight: 700, color: '#fff', textDecoration: 'none', padding: '9px 22px', borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', boxShadow: '0 2px 16px rgba(26,86,219,0.45)', transition: 'all 0.15s', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-1px)'; el.style.boxShadow = '0 8px 28px rgba(26,86,219,0.65)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 2px 16px rgba(26,86,219,0.45)'; }}>
              Start Free → <Icon.Arrow />
            </a>
          </div>

          {/* Hamburger */}
          <button onClick={() => setMobileOpen(o => !o)} className="nx-mob"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 9, cursor: 'pointer', padding: '7px 9px', color: '#fff', display: 'none', alignItems: 'center', justifyContent: 'center' }}>
            {mobileOpen ? <Icon.X /> : <Icon.Menu />}
          </button>
        </div>
      </nav>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 198 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile slide-down drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            style={{ position: 'fixed', top: 0, left: 0, right: 0, background: '#0d1829', zIndex: 199, padding: '20px 24px 28px', boxShadow: '0 16px 56px rgba(0,0,0,0.6)', borderRadius: '0 0 24px 24px', display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <Image src="/images/naturexpress-eudr-logo.png" alt="NatureXpress EUDR" width={148} height={36} style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
              <button onClick={() => setMobileOpen(false)} style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, padding: 10, cursor: 'pointer', color: '#fff' }}><Icon.X /></button>
            </div>
            {NAV.map(l => (
              <a key={l.label} href={l.href} onClick={() => setMobileOpen(false)}
                style={{ fontSize: 16, fontWeight: 600, color: '#e2e8f0', textDecoration: 'none', padding: '14px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'block', fontFamily: 'inherit' }}>{l.label}</a>
            ))}
            <div style={{ display: 'flex', gap: 10, paddingTop: 20 }}>
              <a href="/login" style={{ flex: 1, textAlign: 'center', padding: '12px', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#e2e8f0', textDecoration: 'none', background: 'rgba(255,255,255,0.05)' }}>Log In</a>
              <a href="/signup" style={{ flex: 1, textAlign: 'center', padding: '12px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#fff', textDecoration: 'none' }}>Start Free</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════════════════════════════════════════════════
          HERO — full viewport, dark bg, motion animations
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#020b18', minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden', padding: 'clamp(40px,5vw,64px) clamp(16px,4vw,48px)' }}>

        {/* Animated blobs */}
        <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(26,86,219,0.15) 0%, transparent 70%)', pointerEvents: 'none', animation: 'nx-blob-1 20s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-8%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,163,84,0.10) 0%, transparent 65%)', pointerEvents: 'none', animation: 'nx-blob-2 26s ease-in-out infinite' }} />

        {/* Dot grid overlay */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)', gap: 56, alignItems: 'center', position: 'relative' }} className="nx-hero-grid">

          {/* ── Left side ── */}
          <div>
            {/* Alert badge */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0 }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 9, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: 100, padding: '7px 16px', marginBottom: 28 }}>
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', flexShrink: 0, animation: 'nx-pulse 2s ease infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.04em', fontFamily: 'Inter,sans-serif' }}>🚨 340+ Indian coffee shipments blocked at EU customs in Q1 2026</span>
            </motion.div>

            {/* H1 — each line fades up with stagger */}
            <h1 className="nx-hero-h1" style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(36px,5vw,64px)', fontWeight: 900, lineHeight: 1.05, margin: '0 0 24px', letterSpacing: '-0.04em' }}>
              {[
                { text: 'Your EU shipment', color: '#fff' },
                { text: 'could be seized', color: '#fff' },
                { text: 'at customs.', color: '#ef4444' },
              ].map((line, i) => (
                <motion.span
                  key={line.text}
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.1 + i * 0.12 }}
                  style={{ display: 'block', color: line.color }}>
                  {line.text}
                </motion.span>
              ))}
            </h1>

            {/* Subheadline */}
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.6 }}
              style={{ fontSize: 'clamp(14px,1.6vw,18px)', color: '#93c5fd', lineHeight: 1.7, margin: '0 0 28px', maxWidth: 540, fontFamily: 'Inter,sans-serif', fontWeight: 400 }}>
              EUDR enforcement is live. EU customs now blocks every coffee, cocoa and spice shipment without a satellite-verified DDS. NatureXpress generates your complete compliance package — TRACES NT ready — in 48 hours.
            </motion.p>

            {/* Feature pills */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 }}>
              {['✓ 48hr DDS', '✓ Satellite verified', '✓ TRACES NT XML', '✓ Free for 3 shipments'].map(pill => (
                <span key={pill} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'rgba(16,163,84,0.10)', border: '1px solid rgba(16,163,84,0.3)', borderRadius: 100, padding: '5px 12px', fontSize: 12, color: '#4ade80', fontWeight: 600, fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap' }}>
                  {pill}
                </span>
              ))}
            </motion.div>

            {/* CTA buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.0 }}
              style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <motion.a
                href="/signup"
                whileHover={{ scale: 1.03 }}
                style={{ padding: '16px 32px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 14, fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 40px rgba(26,86,219,0.5)', whiteSpace: 'nowrap', flexShrink: 0, fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
                Get Compliant Free → <Icon.Arrow />
              </motion.a>
              <a href="#how-it-works"
                style={{ padding: '16px 24px', background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 14, fontSize: 15, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0, fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none', transition: 'border-color 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.4)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.2)'; }}>
                See How It Works
              </a>
            </motion.div>

            {/* Trust line */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 0.4 }}
              style={{ margin: 0, fontSize: 13, color: '#475569', fontFamily: 'Inter,sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Icon.Shield /> Free forever · No credit card · 3 shipments included
            </motion.p>
          </div>

          {/* ── Right side: floating dashboard card + auth ── */}
          <div className="nx-hero-card">
            <motion.div
              initial={{ opacity: 0, y: 30, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 80, damping: 20, delay: 0.3 }}>
              <SatelliteCard />
            </motion.div>
            <HeroAuthCard prefillEmail={email} />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          MARQUEE TRUST BAR
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'rgba(255,255,255,0.02)', borderTop: '1px solid rgba(255,255,255,0.06)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '16px 0', overflow: 'hidden' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', paddingLeft: 'clamp(16px,4vw,48px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap', flexShrink: 0 }}>Trusted by Indian exporters</span>
            <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)', flexShrink: 0 }} />
            <div style={{ overflow: 'hidden', flex: 1, maskImage: 'linear-gradient(90deg,transparent,black 5%,black 95%,transparent)', WebkitMaskImage: 'linear-gradient(90deg,transparent,black 5%,black 95%,transparent)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, animation: 'nx-marquee 22s linear infinite', width: 'max-content' }}>
                {['Karnataka Coffee Board', 'Coorg Specialty Exports', 'Kerala Growers Co-op', 'Wayanad Estate Group', 'Chikmagalur Traders', 'Mysore Organic Exports', 'MP Soya Exporters', 'TN Agro Trade',
                  'Karnataka Coffee Board', 'Coorg Specialty Exports', 'Kerala Growers Co-op', 'Wayanad Estate Group', 'Chikmagalur Traders', 'Mysore Organic Exports', 'MP Soya Exporters', 'TN Agro Trade',
                ].map((name, idx) => (
                  <span key={idx} style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', fontFamily: 'Outfit,sans-serif', padding: '7px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, whiteSpace: 'nowrap' }}>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          ANIMATED STATS ROW
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#020b18', padding: 'clamp(56px,7vw,80px) 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }} className="nx-reveal">
          <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 36, fontFamily: 'Inter,sans-serif' }}>
            Trusted by Indian coffee exporters · Karnataka · Kerala · Coorg · Chikmagalur · Wayanad
          </p>
          <div className="nx-stat-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '1px', background: 'rgba(255,255,255,0.05)', borderRadius: 20, overflow: 'hidden' }}>
            <StatCard target={1200} suffix="+" label="Farmers Verified"  color="#3b82f6" />
            <StatCard target={340}  suffix="+" label="DDS Generated"     color="#8b5cf6" />
            <StatCard value="98.6%" label="Compliance Rate"              color="#10b981" />
            <StatCard target={27}   suffix=""  label="EU Member States"  color="#f59e0b" />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PAIN vs SOLUTION
      ══════════════════════════════════════════════════════ */}
      <section id="platform" style={{ background: 'linear-gradient(180deg, #020b18 0%, #0a0f1a 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>The Problem You&apos;re Facing</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.03em' }}>Most Indian exporters are doing this wrong</h2>
            <p style={{ fontSize: 17, color: '#475569', margin: '0 auto', maxWidth: 540, lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>EU customs is now the moment of truth — no DDS, no entry.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }} className="nx-two-col nx-reveal">
            {/* Without */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.55 }}
              style={{ background: 'rgba(239,68,68,0.04)', border: '1.5px solid rgba(239,68,68,0.2)', borderRadius: 20, padding: 'clamp(22px,3vw,36px)' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 100, padding: '5px 14px', marginBottom: 24 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', fontFamily: 'Inter,sans-serif' }}>❌ Manual · slow · expensive · risky</span>
              </div>
              <p style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 800, color: '#ef4444', fontFamily: 'Outfit,sans-serif' }}>Without NatureXpress</p>
              {[
                { title: 'WhatsApp coordination', desc: 'GPS lost in group chats, 200+ farmers, weeks of follow-up' },
                { title: 'Excel nightmares', desc: 'No validation, easy to miss EUDR requirements, version chaos' },
                { title: '₹50k/month consultant', desc: 'Still misses satellite checks, slow turnaround, wrong format' },
                { title: '2–4 weeks per DDS', desc: 'Shipment delayed. EU buyer relationship at risk.' },
                { title: 'Customs rejection', desc: 'Demurrage costs pile up. Buyer moves to another supplier.' },
                { title: 'TRACES NT panic', desc: '"What XML format? Where do I upload this?"' },
              ].map((row, i) => (
                <motion.div
                  key={row.title}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid rgba(239,68,68,0.08)' }}>
                  <div style={{ width: 24, height: 24, borderRadius: 7, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#ef4444', fontWeight: 700, fontSize: 12 }}>✗</div>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#e2e8f0', fontFamily: 'Outfit,sans-serif' }}>{row.title}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{row.desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>

            {/* With */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.55 }}
              style={{ background: 'rgba(16,163,84,0.04)', border: '1.5px solid rgba(16,163,84,0.15)', borderRadius: 20, padding: 'clamp(22px,3vw,36px)' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(16,163,84,0.1)', border: '1px solid rgba(16,163,84,0.25)', borderRadius: 100, padding: '5px 14px', marginBottom: 24 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#4ade80', fontFamily: 'Inter,sans-serif' }}>✅ Automated · fast · audit-ready</span>
              </div>
              <p style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 800, color: '#4ade80', fontFamily: 'Outfit,sans-serif' }}>With NatureXpress</p>
              {[
                { title: 'Bulk CSV upload', desc: 'Import 500 farmers with GPS coordinates in 2 minutes. Auto-validated.' },
                { title: 'Satellite verified', desc: 'Every farm plot checked against Sentinel-2 imagery at Dec 2020 baseline.' },
                { title: 'No consultant needed', desc: 'Platform handles all EUDR requirements. Free for 3 shipments.' },
                { title: '48-hour turnaround', desc: 'Upload CSV Monday morning. TRACES NT XML ready by Tuesday.' },
                { title: 'Customs cleared', desc: 'EU buyers receive your compliance certificate with QR code. Trust built.' },
                { title: 'EU buyer confidence', desc: '"Our supplier sends satellite-verified DDS. Zero compliance risk." — EU buyer.' },
              ].map((row, i) => (
                <motion.div
                  key={row.title}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid rgba(16,163,84,0.06)' }}>
                  <div style={{ width: 24, height: 24, borderRadius: 7, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#4ade80', fontWeight: 700, fontSize: 12 }}>✓</div>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#e2e8f0', fontFamily: 'Outfit,sans-serif' }}>{row.title}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{row.desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRODUCT SCREENSHOT
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#020b18', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)', overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: '60%', height: 400, background: 'radial-gradient(ellipse,rgba(26,86,219,0.1) 0%,transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#0891b2', background: 'rgba(8,145,178,0.1)', border: '1px solid rgba(8,145,178,0.28)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>See It In Action</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3.2vw,40px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>Your compliance command centre</h2>
            <p style={{ fontSize: 16, color: '#475569', margin: 0, fontFamily: 'Inter,sans-serif' }}>Everything from satellite checks to DDS filing — in one dashboard.</p>
          </div>

          {/* Browser mockup with floating badges */}
          <div style={{ position: 'relative' }} ref={mockRef}>
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={mockInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              style={{ borderRadius: 18, overflow: 'hidden', boxShadow: '0 32px 96px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}>
              {/* Browser chrome */}
              <div style={{ background: '#1a2335', padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444', opacity: 0.85 }} />
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b', opacity: 0.85 }} />
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#22c55e', opacity: 0.85 }} />
                </div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 7, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="rgba(255,255,255,0.35)" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', fontFamily: 'Inter,sans-serif' }}>eudr.naturexpress.in/dashboard</span>
                </div>
              </div>

              {/* Dashboard content */}
              <div style={{ background: '#f0f4fb', display: 'flex', minHeight: 420 }}>
                {/* Sidebar */}
                <div style={{ width: 200, background: '#0f172a', padding: '20px 0', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 2 }} className="nx-mock-sidebar">
                  <div style={{ padding: '0 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>NatureXpress</div>
                    <div style={{ fontSize: 10, color: '#60a5fa', fontFamily: 'Inter,sans-serif' }}>EUDR Platform</div>
                  </div>
                  {[
                    { label: 'Dashboard',      active: true,  dot: '#3b82f6' },
                    { label: 'Shipments',      active: false, dot: '#7c3aed' },
                    { label: 'Farmers',        active: false, dot: '#16a34a' },
                    { label: 'DDS Statements', active: false, dot: '#0ea5e9' },
                    { label: 'Satellite Check',active: false, dot: '#f59e0b' },
                  ].map(item => (
                    <div key={item.label} style={{ padding: '9px 16px', background: item.active ? 'rgba(59,130,246,0.15)' : 'transparent', borderLeft: item.active ? '2px solid #3b82f6' : '2px solid transparent', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: item.dot, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: item.active ? '#fff' : '#475569', fontFamily: 'Inter,sans-serif', fontWeight: item.active ? 600 : 400 }}>{item.label}</span>
                    </div>
                  ))}
                </div>

                {/* Main content */}
                <div style={{ flex: 1, padding: '20px', overflow: 'hidden' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 16, fontFamily: 'Outfit,sans-serif' }}>Compliance Overview</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }} className="nx-mock-kpis">
                    {[
                      { label: 'Shipments',  val: '12',  sub: '3 active',         color: '#1a56db', bg: '#eff6ff' },
                      { label: 'Farmers',    val: '847', sub: '98% verified',      color: '#16a34a', bg: '#f0fdf4' },
                      { label: 'DDS Filed',  val: '34',  sub: 'TRACES NT ready',   color: '#7c3aed', bg: '#f5f3ff' },
                      { label: 'Compliance', val: '96%', sub: '↑ from last month', color: '#0ea5e9', bg: '#ecfeff' },
                    ].map(kpi => (
                      <div key={kpi.label} style={{ background: '#fff', borderRadius: 10, padding: '12px', border: '1px solid #e8ecf4' }}>
                        <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{kpi.label}</div>
                        <div style={{ fontSize: 20, fontWeight: 800, color: kpi.color, fontFamily: 'Outfit,sans-serif', lineHeight: 1.1 }}>{kpi.val}</div>
                        <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'Inter,sans-serif', marginTop: 2 }}>{kpi.sub}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: '#fff', borderRadius: 10, padding: '14px', border: '1px solid #e8ecf4', marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>Satellite Verification Progress</span>
                      <span style={{ fontSize: 11, color: '#22c55e', fontWeight: 600, background: '#f0fdf4', padding: '2px 8px', borderRadius: 5, fontFamily: 'Inter,sans-serif' }}>832 / 847 checked</span>
                    </div>
                    <div style={{ background: '#f1f5f9', borderRadius: 6, height: 8, overflow: 'hidden' }}>
                      <div style={{ width: '98.2%', height: '100%', background: 'linear-gradient(90deg,#22c55e,#16a34a)', borderRadius: 6 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 14, marginTop: 8 }}>
                      {[{ label: 'Compliant', count: 810, color: '#22c55e' }, { label: 'Risk flagged', count: 22, color: '#f59e0b' }, { label: 'Pending', count: 15, color: '#94a3b8' }].map(s => (
                        <span key={s.label} style={{ fontSize: 10, color: s.color, fontFamily: 'Inter,sans-serif', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color, display: 'inline-block' }} />{s.count} {s.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e8ecf4', overflow: 'hidden' }}>
                    <div style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'Inter,sans-serif' }}>Recent Shipments</div>
                    {[
                      { id: 'SHP-2024-012', dest: 'Hamburg, DE',   farmers: 180, status: 'DDS Ready',       sc: '#22c55e', sb: '#f0fdf4' },
                      { id: 'SHP-2024-011', dest: 'Rotterdam, NL', farmers: 95,  status: 'Satellite Check', sc: '#f59e0b', sb: '#fffbeb' },
                      { id: 'SHP-2024-010', dest: 'Antwerp, BE',   farmers: 220, status: 'Filed',           sc: '#1a56db', sb: '#eff6ff' },
                    ].map(row => (
                      <div key={row.id} style={{ display: 'flex', alignItems: 'center', padding: '9px 14px', borderBottom: '1px solid #f8faff', gap: 10 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#0f172a', fontFamily: 'Inter,sans-serif', flex: 1 }}>{row.id}</span>
                        <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', flex: 1 }}>{row.dest}</span>
                        <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', flex: 0.7 }}>{row.farmers} farmers</span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: row.sc, background: row.sb, padding: '2px 8px', borderRadius: 5, fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap' }}>{row.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Floating badge callouts */}
            {[
              { text: '🛰 Satellite verified', style: { top: '-18px', right: '80px' }, delay: 0.5 },
              { text: '📄 TRACES NT ready',    style: { bottom: '-14px', left: '80px' }, delay: 0.7 },
              { text: '⚡ 48hr turnaround',    style: { top: '38%', right: '-20px' }, delay: 0.9 },
            ].map(badge => (
              <motion.div
                key={badge.text}
                className="nx-floating-badge"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={mockInView ? { opacity: 1, scale: 1 } : {}}
                transition={{ type: 'spring', stiffness: 200, damping: 18, delay: badge.delay }}
                style={{ position: 'absolute', ...badge.style, background: '#fff', borderRadius: 100, padding: '8px 16px', fontSize: 12, fontWeight: 700, color: '#0f172a', fontFamily: 'Inter,sans-serif', boxShadow: '0 8px 32px rgba(0,0,0,0.25)', border: '1px solid rgba(0,0,0,0.06)', zIndex: 10, whiteSpace: 'nowrap' }}>
                {badge.text}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS
      ══════════════════════════════════════════════════════ */}
      <section id="how-it-works" style={{ background: '#f8faff', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#4338ca', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>How It Works</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>From data upload to EU submission in 4 steps</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>The fastest path from your Excel sheet to a TRACES NT-ready compliance package.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0, position: 'relative' }} className="nx-steps">
            <div className="nx-conn" style={{ position: 'absolute', top: 40, left: '12.5%', right: '12.5%', height: 0, borderTop: '2px dashed rgba(148,163,184,0.3)', zIndex: 0 }} />
            {[
              { num: '01', color: '#1a56db', bg: 'linear-gradient(135deg,#1a56db,#3b82f6)', title: 'Upload Farmer Data',      desc: 'Import GPS data via CSV or Excel. Every coordinate validated instantly. Errors flagged before you continue.',    icon: <Icon.StepUpload /> },
              { num: '02', color: '#7c3aed', bg: 'linear-gradient(135deg,#7c3aed,#a855f7)', title: 'Satellite Verification',  desc: 'Each farm plot cross-checked against Sentinel-2 imagery. Deforestation flags raised automatically.',             icon: <Icon.StepSatellite /> },
              { num: '03', color: '#0ea5e9', bg: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', title: 'Generate DDS + XML',       desc: 'One click generates your Due Diligence Statement and TRACES NT XML. No XML knowledge needed.',                  icon: <Icon.StepDocument /> },
              { num: '04', color: '#16a34a', bg: 'linear-gradient(135deg,#16a34a,#22c55e)', title: 'Submit & Stay Compliant', desc: 'Upload to EU TRACES NT, share your compliance certificate with your EU buyer. Done.',                          icon: <Icon.StepShield /> },
            ].map((step, idx) => (
              <motion.div
                key={step.num}
                data-step-idx={idx}
                className="nx-step-item"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                whileHover={{ scale: 1.03 }}
                style={{ textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 20px', cursor: 'default' }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: step.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: `0 8px 28px ${step.color}50`, border: '4px solid #f8faff', color: '#fff' }}>
                  {step.icon}
                </div>
                <div style={{ fontFamily: 'Outfit,sans-serif', fontSize: 11, fontWeight: 900, color: step.color, letterSpacing: '0.12em', marginBottom: 10 }}>{step.num}</div>
                <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.3, fontFamily: 'Outfit,sans-serif' }}>{step.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FEATURES GRID
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#020b18', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#7c3aed', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Everything You Need</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.03em' }}>One platform. Farm to EU customs.</h2>
            <p style={{ fontSize: 17, color: '#475569', margin: 0, fontFamily: 'Inter,sans-serif' }}>Built specifically for Indian coffee, cocoa, soy, and timber exporters.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }} className="nx-feature-grid">
            {[
              { icon: <Icon.Satellite />, bg: 'rgba(59,130,246,0.1)',  color: '#60a5fa', glow: '0 0 30px rgba(59,130,246,0.3)',  title: 'Satellite Risk Detection',      desc: 'Sentinel-2 monitoring verifies zero-deforestation per GPS polygon — traceable to the Dec 2020 cutoff with full audit evidence.' },
              { icon: <Icon.Map />,       bg: 'rgba(139,92,246,0.1)',  color: '#a78bfa', glow: '0 0 30px rgba(139,92,246,0.3)',  title: 'Farm-to-Shipment Traceability', desc: 'Map individual farmers to final shipments. Manage GPS polygons, farmer IDs, and legal documentation in one dashboard.' },
              { icon: <Icon.FileCheck />, bg: 'rgba(16,185,129,0.1)',  color: '#34d399', glow: '0 0 30px rgba(16,185,129,0.3)',  title: 'Auto DDS Engine',               desc: 'Generate compliant Due Diligence Statements in minutes. Direct TRACES NT XML export, ready for EU customs declarations.' },
              { icon: <Icon.Brain />,     bg: 'rgba(245,158,11,0.1)',  color: '#fbbf24', glow: '0 0 30px rgba(245,158,11,0.3)',  title: 'AI Compliance Advisor',         desc: 'Claude AI analyses your shipment data and generates a personalised action plan — risk score, blocking issues, remediation.' },
              { icon: <Icon.BarChart />,  bg: 'rgba(6,182,212,0.1)',   color: '#22d3ee', glow: '0 0 30px rgba(6,182,212,0.3)',   title: 'Compliance Analytics',          desc: 'Real-time dashboard with compliance rates, risk scores, and shipment status — everything auditors need in one view.' },
              { icon: <Icon.Upload />,    bg: 'rgba(236,72,153,0.1)',  color: '#f472b6', glow: '0 0 30px rgba(236,72,153,0.3)',  title: 'Bulk CSV Upload',               desc: 'Upload hundreds of farmer records in one file. Engine validates GPS, geo-codes, and runs satellite checks automatically.' },
            ].map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
                whileHover={{ y: -8, boxShadow: f.glow, borderColor: 'rgba(255,255,255,0.15)' }}
                style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '28px', cursor: 'default', position: 'relative', overflow: 'hidden', transition: 'border-color 0.25s' }}>
                <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 80% 80% at 50% 120%, ${f.color}08, transparent)`, pointerEvents: 'none' }} />
                <FeatureIcon icon={f.icon} bg={f.bg} color={f.color} />
                <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: '#f1f5f9', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em', position: 'relative' }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.7, fontFamily: 'Inter,sans-serif', position: 'relative' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRICING
      ══════════════════════════════════════════════════════ */}
      <section id="pricing" style={{ background: '#020b18', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#059669', background: 'rgba(5,150,105,0.1)', border: '1px solid rgba(5,150,105,0.25)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Pricing</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.03em' }}>Start free. Scale as you grow.</h2>
            <p style={{ fontSize: 17, color: '#475569', margin: 0, fontFamily: 'Inter,sans-serif' }}>No credit card required to start. Cancel anytime.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, maxWidth: 980, margin: '0 auto', alignItems: 'start' }} className="nx-pricing">
            {([
              {
                name: 'Free', price: '₹0', period: 'forever', dark: false, popular: false,
                desc: 'Try NatureXpress with a small export batch',
                cta: 'Start Free — No card', href: '/signup',
                ctaBg: 'rgba(255,255,255,0.07)', ctaColor: '#e2e8f0', ctaBdr: '1px solid rgba(255,255,255,0.12)',
                bg: 'rgba(255,255,255,0.025)', bdr: 'rgba(255,255,255,0.08)',
                features: ['3 shipments', '50 farmers total', '10 satellite checks', '3 DDS statements', 'Farm map view', 'Basic compliance dashboard', 'CSV export'],
                locked: ['Bulk CSV import', 'AI Compliance Advisor', 'Compliance certificate PDF', 'Supplier portal'],
              },
              {
                name: 'Pro', price: '₹4,999', period: '/month', dark: true, popular: true,
                desc: 'For growing exporters with regular EU shipments',
                cta: 'Start Pro Free Trial', href: '/signup?plan=pro',
                ctaBg: 'linear-gradient(135deg,#1a56db,#3b82f6)', ctaColor: '#fff', ctaBdr: 'none',
                bg: 'linear-gradient(155deg,#0d1a3a,#122060)', bdr: 'rgba(59,130,246,0.4)',
                features: ['200 shipments', '5,000 farmers total', '2,000 satellite checks', '200 DDS statements', 'Bulk CSV import', 'AI Compliance Advisor (Claude)', 'Compliance certificate PDF', 'Supplier portal', 'Priority support'],
                locked: [],
              },
              {
                name: 'Enterprise', price: 'Custom', period: '', dark: false, popular: false,
                desc: 'For large exporters and compliance teams',
                cta: 'Contact Sales', href: 'mailto:sales@naturexpress.in',
                ctaBg: 'rgba(245,158,11,0.1)', ctaColor: '#fbbf24', ctaBdr: '1px solid rgba(245,158,11,0.25)',
                bg: 'rgba(245,158,11,0.04)', bdr: 'rgba(245,158,11,0.2)',
                features: ['Unlimited shipments', 'Unlimited farmers', 'Unlimited satellite checks', 'Custom integrations', 'Dedicated account manager', 'SLA guarantee', 'Audit-ready reports', 'White-label option'],
                locked: [],
              },
            ] as Array<{name:string;price:string;period:string;dark:boolean;popular:boolean;desc:string;cta:string;href:string;ctaBg:string;ctaColor:string;ctaBdr:string;bg:string;bdr:string;features:string[];locked:string[]}>).map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                className={plan.popular ? 'nx-pro-card' : undefined}
                style={{ background: plan.bg, border: `2px solid ${plan.bdr}`, borderRadius: 22, padding: 'clamp(22px,2.5vw,30px)', position: 'relative', transform: plan.popular ? 'scale(1.04)' : 'none' }}>
                {plan.popular && (
                  <div style={{ position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(90deg,#1a56db,#7c3aed)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '6px 18px', borderRadius: '0 0 14px 14px', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', fontFamily: 'Inter,sans-serif' }}>Most Popular</div>
                )}
                <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: plan.dark ? '#60a5fa' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em', fontFamily: 'Inter,sans-serif' }}>{plan.name}</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 8 }}>
                  <span style={{ fontFamily: 'Outfit,sans-serif', fontSize: 34, fontWeight: 900, color: plan.dark ? '#fff' : '#e2e8f0', letterSpacing: '-0.03em' }}>{plan.price}</span>
                  {plan.period && <span style={{ fontSize: 13, color: plan.dark ? '#93c5fd' : '#64748b', fontFamily: 'Inter,sans-serif' }}>{plan.period}</span>}
                </div>
                <p style={{ fontSize: 13, color: plan.dark ? '#93c5fd' : '#64748b', margin: '0 0 22px', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{plan.desc}</p>
                <a href={plan.href} style={{ display: 'block', textAlign: 'center', padding: '12px', background: plan.ctaBg, color: plan.ctaColor, borderRadius: 12, fontSize: 13, fontWeight: 700, textDecoration: 'none', border: plan.ctaBdr, marginBottom: 22, boxShadow: plan.popular ? '0 4px 20px rgba(26,86,219,0.5)' : 'none', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}>{plan.cta}</a>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ color: plan.dark ? '#4ade80' : '#22c55e', flexShrink: 0, marginTop: 1 }}><Icon.Check /></div>
                      <span style={{ fontSize: 12, color: plan.dark ? '#bfdbfe' : '#94a3b8', lineHeight: 1.5, fontFamily: 'Inter,sans-serif' }}>{f}</span>
                    </div>
                  ))}
                  {plan.locked.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ color: '#334155', flexShrink: 0, marginTop: 1 }}><Icon.Lock /></div>
                      <span style={{ fontSize: 12, color: '#334155', lineHeight: 1.5, fontFamily: 'Inter,sans-serif' }}>{f}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 36 }}>
            <a href="/pricing" style={{ fontSize: 14, fontWeight: 600, color: '#60a5fa', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5, padding: '10px 24px', borderRadius: 10, border: '1px solid rgba(96,165,250,0.25)', background: 'rgba(96,165,250,0.06)' }}>
              Compare all plans in detail →
            </a>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          TESTIMONIALS
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#0a0f1a', padding: 'clamp(56px,7vw,92px) clamp(16px,4vw,48px)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: '80%', height: 500, background: 'radial-gradient(ellipse,rgba(59,130,246,0.06) 0%,transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.012) 1px,transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1280, margin: '0 auto', position: 'relative' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Real Results</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,42px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>What exporters say after their first shipment</h2>
            <p style={{ fontSize: 15, color: '#334155', margin: 0, fontFamily: 'Inter,sans-serif' }}>From WhatsApp coordination chaos to verified DDS — the real compliance journey.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18 }} className="nx-testimonials-grid">
            {([
              { emoji: '☕', avatarBg: 'linear-gradient(135deg,rgba(146,64,14,0.5),rgba(120,53,15,0.5))', stars: 5, tag: 'Coffee · 180 farms', tagColor: '#fb923c', name: 'Rajesh H.', role: 'Director · Karnataka Coffee Estate', quote: 'Our Hamburg shipment got held at customs in January. The EU buyer sent a rejection notice asking for GPS-verified DDS. I had no idea what TRACES NT even was. I uploaded farmer data on Sunday evening. By Tuesday the XML was ready. Buyer got the certificate Thursday. That shipment was ₹28 lakhs — would have lost the buyer entirely.' },
              { emoji: '🌿', avatarBg: 'linear-gradient(135deg,rgba(21,128,61,0.5),rgba(22,101,52,0.5))', stars: 5, tag: 'Coffee · 210 farms', tagColor: '#4ade80', name: 'Arun M.',    role: 'Export Manager · Coorg Estate', quote: 'We were paying a consultant ₹45,000/month who was sending us Word documents and calling them DDS. Found out from our Rotterdam contact that the format was completely wrong. NatureXpress generated proper TRACES NT XML in 3 hours, not 3 weeks. Cancelled the consultant contract immediately.' },
              { emoji: '📍', avatarBg: 'linear-gradient(135deg,rgba(59,130,246,0.4),rgba(37,99,235,0.4))',  stars: 5, tag: 'Coffee · 160 farms', tagColor: '#60a5fa', name: 'Suresh K.',  role: 'Director · First EU Shipment', quote: 'Collecting GPS was the nightmare. Some farmers gave village names, some gave phone addresses. NatureXpress has a supplier link — I sent it to my field team, they captured coordinates on their phones. Saved me 2 weeks of back-and-forth. The CSV import validated everything before I even started the DDS.' },
              { emoji: '🚢', avatarBg: 'linear-gradient(135deg,rgba(126,34,206,0.5),rgba(109,40,217,0.5))', stars: 5, tag: 'Coffee · 320 farms', tagColor: '#c084fc', name: 'Deepa R.',   role: 'Operations Lead · Wayanad', quote: 'One farm in our batch flagged as deforestation-risk during satellite check. With the old process that would have delayed our entire DDS by weeks. NatureXpress flagged it instantly, let us exclude that plot and proceed with the remaining 319. Shipment cleared. Handled the flagged farm separately afterward.' },
              { emoji: '✅', avatarBg: 'linear-gradient(135deg,rgba(8,145,178,0.5),rgba(14,116,144,0.5))',  stars: 5, tag: 'Coffee · 95 farms',  tagColor: '#22d3ee', name: 'Vikram T.',  role: 'Procurement Manager · Chikmagalur', quote: "I was skeptical — I thought software couldn't handle something this regulatory. The DDS had our actual GPS polygons, properly formatted, matching exactly what TRACES NT expected. I've now filed 4 DDS statements on the platform. Zero rejections. The satellite verification report is something EU buyers actually ask for now." },
              { emoji: '📋', avatarBg: 'linear-gradient(135deg,rgba(15,118,110,0.5),rgba(17,94,89,0.5))',   stars: 5, tag: 'Groundnut+Soya · 55 farms', tagColor: '#2dd4bf', name: 'Ananya P.', role: 'Compliance Officer · Gujarat', quote: "Our EU buyer's compliance team did a spot audit of our DDS — asked for timestamp logs and satellite verification evidence. I was nervous. But NatureXpress exports the full audit package as PDF including the satellite check timestamps and GPS evidence. The buyer's team said it was one of the most complete packages they'd received from an Indian exporter." },
            ] as Array<{emoji:string;avatarBg:string;stars:number;tag:string;tagColor:string;name:string;role:string;quote:string}>).map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 18, padding: '22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', gap: 2 }}>
                  {[...Array(t.stars)].map((_, si) => (
                    <svg key={si} width="13" height="13" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  ))}
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.8, fontFamily: 'Inter,sans-serif', flex: 1 }}>&ldquo;{t.quote}&rdquo;</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, paddingTop: 13, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: t.avatarBg, border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>{t.emoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#e2e8f0', fontFamily: 'Outfit,sans-serif' }}>{t.name}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 11, color: '#334155', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.role}</p>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 600, color: t.tagColor, background: `${t.tagColor}18`, border: `1px solid ${t.tagColor}40`, borderRadius: 5, padding: '3px 8px', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap', flexShrink: 0 }}>{t.tag}</span>
                </div>
              </motion.div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, marginTop: 44, flexWrap: 'wrap' }} className="nx-reveal">
            <div style={{ display: 'flex', gap: 4 }}>
              {[...Array(5)].map((_,i) => <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>)}
            </div>
            <span style={{ fontSize: 13, color: '#334155', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#fff' }}>4.9 / 5</strong> average across 120+ exporters</span>
            <div style={{ width: 1, height: 20, background: '#1e293b' }} />
            <span style={{ fontSize: 13, color: '#334155', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#4ade80' }}>0</strong> DDS rejections since platform launch</span>
            <div style={{ width: 1, height: 20, background: '#1e293b' }} />
            <span style={{ fontSize: 13, color: '#334155', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#60a5fa' }}>48h</strong> average DDS delivery time</span>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FAQ
      ══════════════════════════════════════════════════════ */}
      <section id="faq" style={{ background: '#020b18', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>FAQ</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3vw,40px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>Questions Indian exporters ask us</h2>
            <p style={{ fontSize: 16, color: '#475569', margin: 0, fontFamily: 'Inter,sans-serif' }}>Everything you need to know before getting started.</p>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.025)', borderRadius: 20, padding: '4px 28px 4px', border: '1px solid rgba(255,255,255,0.08)' }}>
            {[
              { q: 'What is EUDR and why does it affect Indian coffee exporters?', a: 'The EU Deforestation Regulation (EU 2023/1115) requires all operators selling coffee, cocoa, soy, palm oil, timber, rubber, and cattle into the EU to prove their products are deforestation-free after December 31, 2020. Indian coffee exporters must provide a verified Due Diligence Statement (DDS) with GPS coordinates for every farm plot — without it, EU customs will reject the shipment.' },
              { q: 'What is a DDS and how do I file it in TRACES NT?', a: 'A Due Diligence Statement is a document you submit to the EU TRACES NT portal before shipping. It includes GPS coordinates for all farm plots, satellite verification of no deforestation since Dec 2020, and your supply chain data. NatureXpress generates the XML file in the exact TRACES NT format — you just upload it directly to the portal.' },
              { q: 'How many farmers can I manage on the free plan?', a: 'The free plan includes 3 shipments, up to 50 farmers in total, and 10 satellite checks. This is sufficient to test the full workflow with a small batch before committing to a paid plan. No credit card required — ever.' },
              { q: 'How accurate is the satellite deforestation check?', a: 'We use Sentinel-2 satellite imagery cross-referenced against global forest baselines. Each GPS polygon is checked for forest cover change since December 31, 2020 — the legal EUDR cutoff. Results include confidence scores and are fully audit-ready for EU regulators.' },
              { q: 'Can I upload GPS data for 200+ farmers at once?', a: 'Yes. The Pro plan supports up to 5,000 farmers via CSV upload. Our engine validates GPS coordinates, runs satellite checks automatically, and flags non-compliant farms before you generate the DDS. A typical 200-farmer import takes under 10 minutes end to end.' },
              { q: "My farmers don't have GPS coordinates. Can I still use NatureXpress?", a: 'Yes. You can use our supplier portal to send farmers a magic link — they submit their own GPS coordinates from their phone. We also support manual coordinate entry with village-level geocoding as a starting point.' },
            ].map(faq => <FAQ key={faq.q} q={faq.q} a={faq.a} />)}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FINAL CTA — starfield + pulsing glow
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#020b18', padding: 'clamp(72px,10vw,110px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Starfield */}
        {STARS.map((star, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              borderRadius: '50%',
              background: '#fff',
              animation: `nx-star-flicker ${star.dur} ${star.delay} ease-in-out infinite`,
              pointerEvents: 'none',
            }}
          />
        ))}

        {/* Glow blob */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '70%', maxWidth: 700, height: '200%', background: 'radial-gradient(ellipse,rgba(26,86,219,0.12) 0%,transparent 65%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', maxWidth: 660, margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}>

            {/* Urgency badge */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 100, padding: '8px 18px', marginBottom: 32 }}>
              <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#ef4444', animation: 'nx-bar-pulse 1.5s ease-in-out infinite', flexShrink: 0 }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.06em', fontFamily: 'Inter,sans-serif' }}>EUDR enforcement is active now — don&apos;t wait</span>
            </div>

            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(28px,4.5vw,52px)', fontWeight: 900, color: '#fff', margin: '0 0 20px', letterSpacing: '-0.04em', lineHeight: 1.08 }}>
              Don&apos;t lose your EU market access.<br />
              <span style={{ background: 'linear-gradient(90deg,#93c5fd,#38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Your first shipment is free.
              </span>
            </h2>

            <p style={{ fontSize: 17, color: '#475569', margin: '0 0 12px', lineHeight: 1.75, fontFamily: 'Inter,sans-serif' }}>
              No credit card required.
            </p>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 24 }}>
              <motion.a
                href="/signup"
                className="nx-cta-btn"
                whileHover={{ scale: 1.04 }}
                style={{ padding: '16px 36px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 14, fontSize: 16, fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 9, fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}>
                Start Free Compliance Check <Icon.Arrow />
              </motion.a>
              <a href="mailto:sales@naturexpress.in"
                style={{ padding: '16px 26px', background: 'rgba(255,255,255,0.05)', color: '#fff', borderRadius: 14, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.15)', fontFamily: 'Inter,sans-serif' }}>
                Talk to Our Team
              </a>
            </div>

            {/* Trust badges */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {['AES-256', 'GDPR', 'TRACES NT', 'EU 2023/1115'].map(b => (
                <span key={b} style={{ fontSize: 11, fontWeight: 600, color: '#334155', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 100, padding: '5px 12px', fontFamily: 'Inter,sans-serif' }}>🔒 {b}</span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
