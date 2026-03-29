'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ─── Layout escape: undoes layout.tsx #main-content padding ──────────────────
const ESCAPE: React.CSSProperties = {
  position: 'relative',
  marginLeft: 'var(--nx-ml,0px)',
  marginTop: 'var(--nx-mt,0px)',
  width: 'var(--nx-w,100%)',
  minHeight: '100vh',
  fontFamily: "'Outfit','Inter',system-ui,sans-serif",
  overflowX: 'hidden',
  background: '#fff',
};

// ─── SVG icon library — consistent, OS-independent ───────────────────────────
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
};

// ─── Animated counter ─────────────────────────────────────────────────────────
function Counter({ to, suffix = '', decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const fired = useRef(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !fired.current) {
        fired.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / 2000, 1);
          const ease = 1 - Math.pow(1 - t, 4);
          setVal(parseFloat((ease * to).toFixed(decimals)));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [to, decimals]);
  return <span ref={ref}>{decimals > 0 ? val.toFixed(decimals) : Math.round(val).toLocaleString('en-IN')}{suffix}</span>;
}

// ─── FAQ accordion ────────────────────────────────────────────────────────────
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid #f1f5f9' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16, fontFamily: 'inherit' }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{q}</span>
        <span style={{ width: 24, height: 24, borderRadius: '50%', background: open ? '#1a56db' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s', color: open ? '#fff' : '#64748b', fontSize: 18, lineHeight: 1, transform: open ? 'rotate(45deg)' : 'none' }}>+</span>
      </button>
      <div style={{ maxHeight: open ? 500 : 0, overflow: 'hidden', transition: 'max-height 0.35s cubic-bezier(0.4,0,0.2,1)' }}>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: '#475569', lineHeight: 1.8, paddingRight: 32 }}>{a}</p>
      </div>
    </div>
  );
}

// ─── Hero auth card — inline Supabase auth, no page redirect ─────────────────
function HeroAuthCard({ prefillEmail }: { prefillEmail: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { if (prefillEmail && !email) setEmail(prefillEmail); }, [prefillEmail]);

  async function submit(e: React.FormEvent) {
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
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>Access Your Dashboard</p>
          <p style={{ margin: 0, fontSize: 11, color: '#93c5fd', marginTop: 2 }}>NatureXpress EUDR Platform</p>
        </div>
      </div>

      {/* Tab */}
      <div style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: 3, marginBottom: 20, gap: 3 }}>
        {(['login', 'signup'] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setError(null); }}
            style={{ flex: 1, padding: '9px', borderRadius: 10, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: 'inherit', transition: 'all 0.2s', background: tab === t ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: tab === t ? '#fff' : '#93c5fd', boxShadow: tab === t ? '0 2px 12px rgba(26,86,219,0.45)' : 'none' }}>
            {t === 'login' ? 'Log In' : 'Sign Up Free'}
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
          style={{ padding: '13px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 20px rgba(26,86,219,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 2 }}>
          {loading ? <><Icon.Spin /> Processing…</> : tab === 'login' ? 'Access Dashboard →' : 'Create Free Account →'}
        </button>
      </form>

      <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
        {[
          { icon: <Icon.Shield />, text: 'AES-256' },
          { icon: <Icon.Shield />, text: 'GDPR' },
          { icon: <Icon.Shield />, text: 'Data never sold' },
        ].map(t => (
          <span key={t.text} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#60a5fa', fontWeight: 500 }}>
            {t.icon} {t.text}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Feature card icon container ──────────────────────────────────────────────
function FeatureIcon({ icon, bg, color }: { icon: React.ReactNode; bg: string; color: string }) {
  return (
    <div style={{ width: 52, height: 52, background: bg, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', color, marginBottom: 18, boxShadow: `0 2px 12px ${bg}80` }}>
      {icon}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function LandingClient() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Redirect already-logged-in users → no sidebar overlap on homepage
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

  // Scroll reveal — IntersectionObserver, no library
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const el = e.target as HTMLElement;
          // Connector line: scaleX animation
          if (el.classList.contains('nx-conn-anim')) {
            el.classList.add('nx-conn-ready');
          } else {
            el.classList.add('nx-revealed');
          }
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    const timer = setTimeout(() => {
      document.querySelectorAll('.nx-reveal, .nx-conn-anim').forEach(el => obs.observe(el));
    }, 100);
    return () => { clearTimeout(timer); obs.disconnect(); };
  }, []);

  // Inject layout padding escape + Google Fonts
  useEffect(() => {
    const id = 'nx-escape';
    if (!document.getElementById(id)) {
      const s = document.createElement('style');
      s.id = id;
      s.textContent = `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700&display=optional');
        @media (max-width:1023px){:root{--nx-mt:-56px;--nx-ml:0px;--nx-w:100vw}}
        @media (min-width:1024px){:root{--nx-mt:0px;--nx-ml:-220px;--nx-w:calc(100% + 220px)}}
      `;
      document.head.appendChild(s);
    }
    return () => { document.getElementById(id)?.remove(); };
  }, []);

  const goSignup = useCallback(() => {
    router.push(email.trim() ? `/signup?email=${encodeURIComponent(email.trim())}` : '/signup');
  }, [email, router]);

  const NAV = [
    { label: 'Platform',     href: '#platform' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing',      href: '#pricing' },
    { label: 'FAQ',          href: '#faq' },
  ];

  return (
    <div style={ESCAPE}>

      {/* ══════════════════════════════════════════════════════
          URGENCY BANNER
      ══════════════════════════════════════════════════════ */}
      <div style={{ background: 'linear-gradient(90deg,#7f1d1d,#991b1b,#b91c1c)', padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', textAlign: 'center' }}>
        <svg width="14" height="14" fill="#fca5a5" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13" stroke="#fca5a5" strokeWidth="2"/><line x1="12" y1="17" x2="12.01" y2="17" stroke="#fca5a5" strokeWidth="2"/></svg>
        <p style={{ margin: 0, fontSize: 12, color: '#fff', fontWeight: 500, lineHeight: 1.5, fontFamily: 'inherit' }}>
          <strong>340+ Indian coffee shipments rejected in Q1 2026.</strong> EU customs blocks entries without a verified DDS.{' '}
          <a href="/signup" style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'underline' }}>Get compliant free →</a>
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════
          NAVBAR
      ══════════════════════════════════════════════════════ */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 200, height: 68, display: 'flex', alignItems: 'center', padding: '0 clamp(16px,4vw,48px)', background: 'rgba(255,255,255,0.98)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderBottom: '1px solid #e2e8f0', boxShadow: scrolled ? '0 2px 20px rgba(10,22,40,0.10)' : '0 1px 4px rgba(10,22,40,0.06)', transition: 'box-shadow 0.3s ease' }}>
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo */}
          <a href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <img
              src="/images/naturexpress-eudr-logo.png"
              alt="NatureXpress EUDR"
              width={148}
              height={36}
              style={{ height: 36, width: 'auto', objectFit: 'contain', display: 'block' }}
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const span = document.createElement('span');
                span.textContent = 'NatureXpress EUDR';
                span.style.cssText = 'font-size:17px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;font-family:Outfit,sans-serif';
                (e.currentTarget as HTMLImageElement).parentNode?.appendChild(span);
              }}
            />
          </a>

          {/* Desktop nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }} className="nx-desk">
            {NAV.map(l => (
              <a key={l.label} href={l.href}
                style={{ fontSize: 14, fontWeight: 500, color: '#374151', textDecoration: 'none', transition: 'color 0.15s', letterSpacing: '-0.01em' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#1a56db'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#374151'; }}>
                {l.label}
              </a>
            ))}
          </div>

          {/* Desktop CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="nx-desk">
            <a href="/login"
              style={{ fontSize: 13, fontWeight: 600, color: '#1a56db', textDecoration: 'none', padding: '8px 18px', borderRadius: 10, border: '1px solid #bfdbfe', background: '#eff6ff', transition: 'all 0.15s' }}>
              Log In
            </a>
            <a href="/signup"
              style={{ fontSize: 13, fontWeight: 700, color: '#fff', textDecoration: 'none', padding: '9px 22px', borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', boxShadow: '0 2px 16px rgba(26,86,219,0.38)', transition: 'all 0.15s', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-1px)'; el.style.boxShadow = '0 6px 24px rgba(26,86,219,0.5)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 2px 16px rgba(26,86,219,0.38)'; }}>
              Start Free <Icon.Arrow />
            </a>
          </div>

          {/* Hamburger */}
          <button onClick={() => setMobileOpen(o => !o)} className="nx-mob"
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 9, cursor: 'pointer', padding: '7px 9px', color: '#0f172a', display: 'none', alignItems: 'center', justifyContent: 'center' }}>
            {mobileOpen ? <Icon.X /> : <Icon.Menu />}
          </button>
        </div>
      </nav>

      {/* Mobile menu backdrop */}
      {mobileOpen && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 198 }} onClick={() => setMobileOpen(false)} />}
      {mobileOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, background: '#fff', zIndex: 199, padding: '20px 24px 28px', boxShadow: '0 16px 56px rgba(0,0,0,0.2)', borderRadius: '0 0 24px 24px', display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
            <img src="/images/naturexpress-eudr-logo.png" alt="NatureXpress" width={148} height={36} style={{ height: 36, width: 'auto', objectFit: 'contain', display: 'block' }}
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            <button onClick={() => setMobileOpen(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: 10, padding: 10, cursor: 'pointer', color: '#374151' }}><Icon.X /></button>
          </div>
          {NAV.map(l => (
            <a key={l.label} href={l.href} onClick={() => setMobileOpen(false)}
              style={{ fontSize: 16, fontWeight: 600, color: '#0f172a', textDecoration: 'none', padding: '14px 0', borderBottom: '1px solid #f8faff', display: 'block', fontFamily: 'inherit' }}>{l.label}</a>
          ))}
          <div style={{ display: 'flex', gap: 10, paddingTop: 20 }}>
            <a href="/login" style={{ flex: 1, textAlign: 'center', padding: '12px', border: '1px solid #bfdbfe', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#1a56db', textDecoration: 'none', background: '#eff6ff' }}>Log In</a>
            <a href="/signup" style={{ flex: 1, textAlign: 'center', padding: '12px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#fff', textDecoration: 'none' }}>Start Free</a>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          HERO — mesh gradient, lighter, eye-friendly
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 30%,#1e3fa3 60%,#2563eb 100%)', minHeight: '92vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden', padding: 'clamp(64px,9vw,100px) clamp(16px,4vw,48px)' }}>

        {/* Layered mesh blobs */}
        <div style={{ position: 'absolute', top: '-10%', right: '-8%', width: 680, height: 680, borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, rgba(96,165,250,0.22) 0%, transparent 70%)', pointerEvents: 'none', filter: 'blur(1px)', animation: 'nx-blob-1 20s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', bottom: '-20%', left: '-10%', width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.14) 0%, transparent 65%)', pointerEvents: 'none', filter: 'blur(2px)', animation: 'nx-blob-2 26s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', top: '40%', left: '35%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 65%)', pointerEvents: 'none' }} />

        {/* Dot grid texture */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 1.5px, transparent 1.5px)', backgroundSize: '36px 36px', pointerEvents: 'none' }} />

        {/* Thin diagonal highlight line */}
        <div style={{ position: 'absolute', top: '15%', left: '-5%', width: '60%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.06), transparent)', transform: 'rotate(-8deg)', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,0.8fr)', gap: 56, alignItems: 'center' }} className="nx-hero-grid">

          {/* Left */}
          <div>
            {/* Live enforcement pill */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.38)', borderRadius: 100, padding: '8px 18px', marginBottom: 32 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', flexShrink: 0, animation: 'nx-pulse 2s ease infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.07em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>EUDR Active · Enforcement started Dec 30, 2025</span>
            </div>

            <h1 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(32px,5vw,62px)', fontWeight: 900, color: '#fff', lineHeight: 1.05, margin: '0 0 24px', letterSpacing: '-0.04em' }}>
              Your EU coffee<br />
              shipments are<br />
              <span style={{ background: 'linear-gradient(90deg,#93c5fd 0%,#38bdf8 45%,#34d399 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                being rejected
              </span>
            </h1>

            <p style={{ fontSize: 'clamp(15px,1.7vw,18px)', color: '#bfdbfe', lineHeight: 1.78, margin: '0 0 36px', maxWidth: 500, fontFamily: 'Inter,sans-serif', fontWeight: 400 }}>
              EU customs now reject coffee, cocoa, and soy without a verified Due Diligence Statement. NatureXpress generates yours automatically — satellite-verified, TRACES NT ready, in 48 hours.
            </p>

            {/* Value bullets with SVG checks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13, marginBottom: 40 }}>
              {[
                'Stop rejected shipments at EU customs — guaranteed',
                'Replace your ₹50,000/month compliance consultant',
                'Upload 500 farmers via CSV, DDS in 48 hours',
                'Satellite-verified against Dec 2020 deforestation baseline',
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(34,197,94,0.18)', border: '1px solid rgba(34,197,94,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1, color: '#4ade80' }}>
                    <Icon.Check />
                  </div>
                  <span style={{ fontSize: 14, color: '#bfdbfe', fontWeight: 500, lineHeight: 1.5, fontFamily: 'Inter,sans-serif' }}>{item}</span>
                </div>
              ))}
            </div>

            {/* Email CTA bar */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && goSignup()}
                placeholder="Enter your work email"
                style={{ flex: '1 1 200px', minWidth: 0, padding: '14px 20px', borderRadius: 14, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 14, outline: 'none', backdropFilter: 'blur(8px)', fontFamily: 'Inter,sans-serif' }} />
              <button onClick={goSignup}
                style={{ padding: '14px 28px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 14, fontSize: 15, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 28px rgba(26,86,219,0.55)', whiteSpace: 'nowrap', flexShrink: 0, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; }}>
                Get Compliant Free <Icon.Arrow />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: '#93c5fd', display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'Inter,sans-serif' }}>
              <Icon.Shield />
              Free forever · No credit card · 3 shipments included · Setup in 5 minutes
            </p>
          </div>

          {/* Right: inline auth */}
          <div className="nx-hero-card">
            <HeroAuthCard prefillEmail={email} />
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SOCIAL PROOF STRIP
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(180deg,#eef3ff 0%,#f5f8ff 100%)', padding: '22px clamp(16px,4vw,48px)', borderBottom: '1px solid #e2e9f8' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 20 }} className="nx-reveal">
            <span style={{ fontSize: 11, fontWeight: 700, color: '#7c93c4', textTransform: 'uppercase', letterSpacing: '0.13em', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap' }}>120+ exporters trust NatureXpress</span>
            <div style={{ width: 1, height: 20, background: '#c7d4ee', flexShrink: 0 }} />
            {['Karnataka Coffee Board', 'Coorg Specialty Exports', 'Kerala Growers Co-op', 'Wayanad Estate Group', 'Chikmagalur Traders'].map((name) => (
              <span key={name} style={{ fontSize: 12, fontWeight: 600, color: '#4a6099', fontFamily: 'Outfit,sans-serif', padding: '5px 14px', background: 'rgba(255,255,255,0.7)', border: '1px solid #d5e0f5', borderRadius: 8, letterSpacing: '-0.01em' }}>{name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          STATS BAR
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '36px clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 28, fontFamily: 'Inter,sans-serif' }} className="nx-reveal">
            Trusted by Indian coffee exporters · Karnataka · Kerala · Coorg · Chikmagalur · Wayanad
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0 }} className="nx-stats nx-reveal">
            {[
              { val: 1200, suffix: '+', d: 0, label: 'Farmers Verified',  color: '#1a56db' },
              { val: 340,  suffix: '+', d: 0, label: 'DDS Generated',     color: '#7c3aed' },
              { val: 98.6, suffix: '%', d: 1, label: 'Compliance Rate',   color: '#16a34a' },
              { val: 27,   suffix: '',  d: 0, label: 'EU Member States',  color: '#0ea5e9' },
            ].map((s, i) => (
              <div key={s.label} style={{ textAlign: 'center', padding: '8px 16px', borderRight: i < 3 ? '1px solid #f1f5f9' : 'none', position: 'relative' }}>
                <div style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(28px,3.5vw,40px)', fontWeight: 900, color: s.color, letterSpacing: '-0.03em', lineHeight: 1 }}>
                  <Counter to={s.val} suffix={s.suffix} decimals={s.d} />
                </div>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 6, fontFamily: 'Inter,sans-serif' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PAIN vs SOLUTION
      ══════════════════════════════════════════════════════ */}
      <section id="platform" style={{ background: 'linear-gradient(180deg, #f8faff 0%, #fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>The Problem You&apos;re Facing</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>Most Indian exporters are doing this wrong</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: '0 auto', maxWidth: 540, lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>EU customs is now the moment of truth — no DDS, no entry.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }} className="nx-two-col nx-reveal">
            {/* Before */}
            <div style={{ background: '#fff', border: '1.5px solid #fecaca', borderRadius: 20, padding: 'clamp(22px,3vw,36px)', boxShadow: '0 4px 24px rgba(239,68,68,0.07)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28, paddingBottom: 20, borderBottom: '1px solid #fee2e2' }}>
                <div style={{ width: 46, height: 46, borderRadius: 14, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#b91c1c', fontFamily: 'Outfit,sans-serif' }}>Without NatureXpress</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', fontFamily: 'Inter,sans-serif' }}>Manual · slow · expensive · risky</p>
                </div>
              </div>
              {[
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>, title: 'WhatsApp coordination', desc: 'Collecting GPS from 200+ farmers one by one, lost in group chats' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>, title: 'Excel nightmares', desc: 'Manually tracking farm plots, no validation, easy to miss EUDR requirements' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>, title: '₹50k/month consultant', desc: "Still misses EUDR specifics, slow turnaround, can't handle satellite verification" },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>, title: '2–4 weeks per DDS', desc: 'By the time you file, shipment is delayed. EU buyer relationship at risk.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>, title: 'Customs rejection', desc: 'Shipment held at port. Demurrage costs. EU buyer moves to another supplier.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01"/></svg>, title: 'Compliance panic', desc: '"What is TRACES NT? What XML format? Where do I upload?"' },
              ].map(row => (
                <div key={row.title} style={{ display: 'flex', gap: 14, padding: '13px 0', borderBottom: '1px solid #fef2f2' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{row.icon}</div>
                  <div><p style={{ margin: '0 0 3px', fontSize: 13, fontWeight: 700, color: '#374151', fontFamily: 'Outfit,sans-serif' }}>{row.title}</p><p style={{ margin: 0, fontSize: 12, color: '#94a3b8', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{row.desc}</p></div>
                </div>
              ))}
            </div>

            {/* After */}
            <div style={{ background: 'linear-gradient(150deg,#0d1f4e 0%,#162d75 60%,#1e3fa3 100%)', border: '1.5px solid rgba(59,130,246,0.35)', borderRadius: 20, padding: 'clamp(22px,3vw,36px)', boxShadow: '0 16px 56px rgba(26,86,219,0.22)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28, paddingBottom: 20, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ width: 46, height: 46, borderRadius: 14, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(26,86,219,0.45)' }}>
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="2" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>With NatureXpress</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#60a5fa', fontFamily: 'Inter,sans-serif' }}>Automated · fast · audit-ready</p>
                </div>
              </div>
              {[
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>, title: 'Bulk CSV upload', desc: 'Import 500 farmers with GPS coordinates in 2 minutes. Auto-validated.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>, title: 'Satellite verified', desc: 'Every farm plot checked against Sentinel-2 imagery at the Dec 2020 baseline.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>, title: 'No consultant needed', desc: 'Platform handles all EUDR requirements. Free for 3 shipments, Pro from ₹4,999/mo.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>, title: '48-hour turnaround', desc: 'Upload CSV Monday morning. TRACES NT XML ready by Tuesday.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>, title: 'Customs cleared', desc: 'EU buyers receive your compliance certificate with QR code. Trust built.' },
                { icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75"/></svg>, title: 'EU buyer confidence', desc: '"Our supplier sends satellite-verified DDS. Zero compliance risk." — EU buyer.' },
              ].map(row => (
                <div key={row.title} style={{ display: 'flex', gap: 14, padding: '13px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{row.icon}</div>
                  <div><p style={{ margin: '0 0 3px', fontSize: 13, fontWeight: 700, color: '#e2e8f0', fontFamily: 'Outfit,sans-serif' }}>{row.title}</p><p style={{ margin: 0, fontSize: 12, color: '#93c5fd', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{row.desc}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FEATURES — proper SVG icons, not emojis
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(180deg,#fff 0%,#f7faff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#7c3aed', background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Everything You Need</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>One platform. Farm to EU customs.</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>Built specifically for Indian coffee, cocoa, soy, and timber exporters.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }} className="nx-feature-grid">
            {[
              { icon: <Icon.Satellite />, bg: '#eff6ff', color: '#1e40af', title: 'Satellite Risk Detection', desc: 'Sentinel-2 monitoring verifies zero-deforestation per GPS polygon — traceable to the Dec 2020 cutoff with full audit evidence for EU regulators.' },
              { icon: <Icon.Map />, bg: '#f0fdf4', color: '#166534', title: 'Farm-to-Shipment Traceability', desc: 'Map individual farmers to final shipments. Manage GPS polygons, farmer IDs, and legal documentation in one compliance dashboard.' },
              { icon: <Icon.FileCheck />, bg: '#f5f3ff', color: '#6d28d9', title: 'Auto DDS Engine', desc: 'Generate compliant Due Diligence Statements in minutes. Direct TRACES NT XML export, ready for seamless EU customs declarations.' },
              { icon: <Icon.Brain />, bg: '#fff7ed', color: '#c2410c', title: 'AI Compliance Advisor', desc: 'Claude AI analyses your shipment data and generates a personalised action plan — risk score, blocking issues, step-by-step remediation.' },
              { icon: <Icon.BarChart />, bg: '#ecfeff', color: '#0e7490', title: 'Compliance Analytics', desc: 'Real-time dashboard with compliance rates, risk scores, and shipment status — everything auditors need in one view.' },
              { icon: <Icon.Upload />, bg: '#f0fdf4', color: '#15803d', title: 'Bulk CSV Upload', desc: 'Upload hundreds of farmer records in one file. Engine validates GPS, geo-codes, and runs satellite checks automatically.' },
            ].map(f => (
              <div key={f.title}
                style={{ background: '#fafbff', border: '1px solid #e8ecf4', borderRadius: 18, padding: '28px', transition: 'all 0.22s', cursor: 'default' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-6px)'; el.style.boxShadow = '0 16px 48px rgba(26,86,219,0.13)'; el.style.borderColor = '#bfdbfe'; el.style.background = '#fff'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = ''; el.style.borderColor = '#e8ecf4'; el.style.background = '#fafbff'; }}>
                <FeatureIcon icon={f.icon} bg={f.bg} color={f.color} />
                <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRODUCT PREVIEW — browser-style mockup
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(180deg,#0d1f4e 0%,#162d75 100%)', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)', overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: '60%', height: 400, background: 'radial-gradient(ellipse, rgba(96,165,250,0.13) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#0891b2', background: 'rgba(8,145,178,0.12)', border: '1px solid rgba(8,145,178,0.32)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>See It In Action</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3.2vw,40px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>Your compliance command centre</h2>
            <p style={{ fontSize: 16, color: '#93c5fd', margin: 0, fontFamily: 'Inter,sans-serif' }}>Everything from satellite checks to DDS filing — in one dashboard.</p>
          </div>
          {/* Browser chrome mockup */}
          <div className="nx-reveal" style={{ borderRadius: 18, overflow: 'hidden', boxShadow: '0 32px 96px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)' }}>
            {/* Browser top bar */}
            <div style={{ background: '#1e2533', padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444', opacity: 0.85 }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f59e0b', opacity: 0.85 }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#22c55e', opacity: 0.85 }} />
              </div>
              <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 7, padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 7 }}>
                <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="rgba(255,255,255,0.4)" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter,sans-serif' }}>eudr.naturexpress.in/dashboard</span>
              </div>
            </div>
            {/* Dashboard UI */}
            <div style={{ background: '#f0f4fb', padding: '0', display: 'flex', minHeight: 420 }}>
              {/* Left sidebar */}
              <div style={{ width: 200, background: '#0f172a', padding: '20px 0', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 2 }} className="nx-mock-sidebar">
                <div style={{ padding: '0 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>NatureXpress</div>
                  <div style={{ fontSize: 10, color: '#60a5fa', fontFamily: 'Inter,sans-serif' }}>EUDR Platform</div>
                </div>
                {[
                  { label: 'Dashboard', active: true, dot: '#3b82f6' },
                  { label: 'Shipments', active: false, dot: '#7c3aed' },
                  { label: 'Farmers', active: false, dot: '#16a34a' },
                  { label: 'DDS Statements', active: false, dot: '#0ea5e9' },
                  { label: 'Satellite Check', active: false, dot: '#f59e0b' },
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
                {/* KPI cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }} className="nx-mock-kpis">
                  {[
                    { label: 'Shipments', val: '12', sub: '3 active', color: '#1a56db', bg: '#eff6ff' },
                    { label: 'Farmers', val: '847', sub: '98% verified', color: '#16a34a', bg: '#f0fdf4' },
                    { label: 'DDS Filed', val: '34', sub: 'TRACES NT ready', color: '#7c3aed', bg: '#f5f3ff' },
                    { label: 'Compliance', val: '96%', sub: '↑ from last month', color: '#0ea5e9', bg: '#ecfeff' },
                  ].map(kpi => (
                    <div key={kpi.label} style={{ background: '#fff', borderRadius: 10, padding: '12px', border: '1px solid #e8ecf4' }}>
                      <div style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{kpi.label}</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: kpi.color, fontFamily: 'Outfit,sans-serif', lineHeight: 1.1 }}>{kpi.val}</div>
                      <div style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'Inter,sans-serif', marginTop: 2 }}>{kpi.sub}</div>
                    </div>
                  ))}
                </div>
                {/* Satellite status bar */}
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
                {/* Recent shipments mini-table */}
                <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e8ecf4', overflow: 'hidden' }}>
                  <div style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'Inter,sans-serif' }}>Recent Shipments</div>
                  {[
                    { id: 'SHP-2024-012', dest: 'Hamburg, DE', farmers: 180, status: 'DDS Ready', statusColor: '#22c55e', statusBg: '#f0fdf4' },
                    { id: 'SHP-2024-011', dest: 'Rotterdam, NL', farmers: 95, status: 'Satellite Check', statusColor: '#f59e0b', statusBg: '#fffbeb' },
                    { id: 'SHP-2024-010', dest: 'Antwerp, BE', farmers: 220, status: 'Filed', statusColor: '#1a56db', statusBg: '#eff6ff' },
                  ].map(row => (
                    <div key={row.id} style={{ display: 'flex', alignItems: 'center', padding: '9px 14px', borderBottom: '1px solid #f8faff', gap: 10 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#0f172a', fontFamily: 'Inter,sans-serif', flex: 1 }}>{row.id}</span>
                      <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', flex: 1 }}>{row.dest}</span>
                      <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'Inter,sans-serif', flex: 0.7 }}>{row.farmers} farmers</span>
                      <span style={{ fontSize: 10, fontWeight: 600, color: row.statusColor, background: row.statusBg, padding: '2px 8px', borderRadius: 5, fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap' }}>{row.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          HOW IT WORKS — crisp SVG icons in circles
      ══════════════════════════════════════════════════════ */}
      <section id="how-it-works" style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#4338ca', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>How It Works</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>From data upload to EU submission in 4 steps</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>The fastest path from your Excel sheet to a TRACES NT-ready compliance package.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0, position: 'relative' }} className="nx-steps">
            {/* Connector — animates scaleX 0→1 on scroll */}
            <div className="nx-conn nx-conn-anim" style={{ position: 'absolute', top: 40, left: '12.5%', right: '12.5%', height: 2, background: 'linear-gradient(90deg,#1a56db,#7c3aed,#0ea5e9,#16a34a)', zIndex: 0, borderRadius: 2 }} />

            {[
              { num: '01', color: '#1a56db', bg: 'linear-gradient(135deg,#1a56db,#3b82f6)', title: 'Upload Farmer Data', desc: 'Import GPS data via CSV or Excel. Every coordinate validated instantly. Errors flagged before you continue.', icon: <Icon.Upload /> },
              { num: '02', color: '#7c3aed', bg: 'linear-gradient(135deg,#7c3aed,#a855f7)', title: 'Satellite Verification', desc: 'Each farm plot cross-checked against Sentinel-2 imagery. Deforestation flags raised automatically.', icon: <Icon.Satellite /> },
              { num: '03', color: '#0ea5e9', bg: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', title: 'Generate DDS + XML', desc: 'One click generates your Due Diligence Statement and TRACES NT XML. No XML knowledge needed.', icon: <Icon.FileCheck /> },
              { num: '04', color: '#16a34a', bg: 'linear-gradient(135deg,#16a34a,#22c55e)', title: 'Submit & Stay Compliant', desc: 'Upload to EU TRACES NT, share your compliance certificate with your EU buyer. Done.', icon: <Icon.Map /> },
            ].map(step => (
              <div key={step.num} style={{ textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 16px' }}>
                <div style={{ width: 80, height: 80, borderRadius: '50%', background: step.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: `0 8px 28px ${step.color}50`, border: '4px solid #f8faff', color: '#fff' }}>
                  <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    {step.icon.props.children}
                  </svg>
                </div>
                <div style={{ fontFamily: 'Outfit,sans-serif', fontSize: 11, fontWeight: 800, color: step.color, letterSpacing: '0.12em', marginBottom: 8 }}>{step.num}</div>
                <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.3, fontFamily: 'Outfit,sans-serif' }}>{step.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          TESTIMONIALS — Multi-card grid
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(160deg,#070e1a 0%,#0d1f4e 50%,#0a1630 100%)', padding: 'clamp(56px,7vw,92px) clamp(16px,4vw,48px)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translate(-50%,-50%)', width: '80%', height: 500, background: 'radial-gradient(ellipse, rgba(59,130,246,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.015) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1280, margin: '0 auto', position: 'relative' }}>

          <div style={{ textAlign: 'center', marginBottom: 52 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Real Results</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,42px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>What exporters say after their first shipment</h2>
            <p style={{ fontSize: 15, color: '#475569', margin: 0, fontFamily: 'Inter,sans-serif' }}>From WhatsApp coordination chaos to verified DDS — the real compliance journey.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18 }} className="nx-testimonials-grid nx-reveal">
            {([
              {
                emoji: '☕', avatarBg: 'linear-gradient(135deg,rgba(146,64,14,0.5),rgba(120,53,15,0.5))',
                stars: 5, tag: 'Coffee · 180 farms', tagColor: '#fb923c', tagBg: 'rgba(251,146,60,0.1)', tagBorder: 'rgba(251,146,60,0.25)',
                name: 'Rajesh H.', role: 'Director · Karnataka Coffee Estate',
                quote: 'Our Hamburg shipment got held at customs in January. The EU buyer sent a rejection notice asking for GPS-verified DDS. I had no idea what TRACES NT even was. I uploaded farmer data on Sunday evening. By Tuesday the XML was ready. Buyer got the certificate Thursday. That shipment was ₹28 lakhs — would have lost the buyer entirely.',
              },
              {
                emoji: '🌿', avatarBg: 'linear-gradient(135deg,rgba(21,128,61,0.5),rgba(22,101,52,0.5))',
                stars: 5, tag: 'Coffee · 210 farms', tagColor: '#4ade80', tagBg: 'rgba(74,222,128,0.1)', tagBorder: 'rgba(74,222,128,0.25)',
                name: 'Arun M.', role: 'Export Manager · Coorg Estate',
                quote: 'We were paying a consultant ₹45,000/month who was sending us Word documents and calling them DDS. Found out from our Rotterdam contact that the format was completely wrong. NatureXpress generated proper TRACES NT XML in 3 hours, not 3 weeks. Cancelled the consultant contract immediately.',
              },
              {
                emoji: '📍', avatarBg: 'linear-gradient(135deg,rgba(59,130,246,0.4),rgba(37,99,235,0.4))',
                stars: 5, tag: 'Coffee · 160 farms', tagColor: '#60a5fa', tagBg: 'rgba(96,165,250,0.1)', tagBorder: 'rgba(96,165,250,0.25)',
                name: 'Suresh K.', role: 'Director · First EU Shipment',
                quote: 'Collecting GPS was the nightmare. Some farmers gave village names, some gave phone addresses. NatureXpress has a supplier link — I sent it to my field team, they captured coordinates on their phones. Saved me 2 weeks of back-and-forth. The CSV import validated everything before I even started the DDS.',
              },
              {
                emoji: '🚢', avatarBg: 'linear-gradient(135deg,rgba(126,34,206,0.5),rgba(109,40,217,0.5))',
                stars: 5, tag: 'Coffee · 320 farms', tagColor: '#c084fc', tagBg: 'rgba(192,132,252,0.1)', tagBorder: 'rgba(192,132,252,0.25)',
                name: 'Deepa R.', role: 'Operations Lead · Wayanad',
                quote: 'One farm in our batch flagged as deforestation-risk during satellite check. With the old process that would have delayed our entire DDS by weeks. NatureXpress flagged it instantly, let us exclude that plot and proceed with the remaining 319. Shipment cleared. Handled the flagged farm separately afterward.',
              },
              {
                emoji: '✅', avatarBg: 'linear-gradient(135deg,rgba(8,145,178,0.5),rgba(14,116,144,0.5))',
                stars: 5, tag: 'Coffee · 95 farms', tagColor: '#22d3ee', tagBg: 'rgba(34,211,238,0.1)', tagBorder: 'rgba(34,211,238,0.25)',
                name: 'Vikram T.', role: 'Procurement Manager · Chikmagalur',
                quote: 'I was skeptical — I thought software couldn\'t handle something this regulatory. The DDS had our actual GPS polygons, properly formatted, matching exactly what TRACES NT expected. I\'ve now filed 4 DDS statements on the platform. Zero rejections. The satellite verification report is something EU buyers actually ask for now.',
              },
              {
                emoji: '📋', avatarBg: 'linear-gradient(135deg,rgba(15,118,110,0.5),rgba(17,94,89,0.5))',
                stars: 5, tag: 'Groundnut+Soya · 55 farms', tagColor: '#2dd4bf', tagBg: 'rgba(45,212,191,0.1)', tagBorder: 'rgba(45,212,191,0.25)',
                name: 'Ananya P.', role: 'Compliance Officer · Gujarat',
                quote: 'Our EU buyer\'s compliance team did a spot audit of our DDS — asked for timestamp logs and satellite verification evidence. I was nervous. But NatureXpress exports the full audit package as PDF including the satellite check timestamps and GPS evidence. The buyer\'s team said it was one of the most complete packages they\'d received from an Indian exporter.',
              },
            ] as Array<{emoji:string;avatarBg:string;stars:number;tag:string;tagColor:string;tagBg:string;tagBorder:string;name:string;role:string;quote:string}>).map(t => (
              <div key={t.name}
                style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 18, padding: '22px', display: 'flex', flexDirection: 'column', gap: 14, transition: 'border-color 0.2s, background 0.2s' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'rgba(255,255,255,0.15)'; el.style.background = 'rgba(255,255,255,0.055)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'rgba(255,255,255,0.08)'; el.style.background = 'rgba(255,255,255,0.035)'; }}>
                {/* Stars */}
                <div style={{ display: 'flex', gap: 2 }}>
                  {[...Array(t.stars)].map((_, i) => (
                    <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                    </svg>
                  ))}
                </div>
                {/* Quote */}
                <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', lineHeight: 1.8, fontFamily: 'Inter,sans-serif', flex: 1 }}>&ldquo;{t.quote}&rdquo;</p>
                {/* Footer */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, paddingTop: 13, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: t.avatarBg, border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>{t.emoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#e2e8f0', fontFamily: 'Outfit,sans-serif' }}>{t.name}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.role}</p>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 600, color: t.tagColor, background: t.tagBg, border: `1px solid ${t.tagBorder}`, borderRadius: 5, padding: '3px 8px', fontFamily: 'Inter,sans-serif', whiteSpace: 'nowrap', flexShrink: 0 }}>{t.tag}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Aggregate trust bar */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, marginTop: 44, flexWrap: 'wrap' }} className="nx-reveal">
            <div style={{ display: 'flex', gap: 4 }}>
              {[...Array(5)].map((_,i) => <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="#fbbf24" stroke="#fbbf24" strokeWidth="1"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>)}
            </div>
            <span style={{ fontSize: 13, color: '#64748b', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#fff' }}>4.9 / 5</strong> average across 120+ exporters</span>
            <div style={{ width: 1, height: 20, background: '#1e293b' }} />
            <span style={{ fontSize: 13, color: '#64748b', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#4ade80' }}>0</strong> DDS rejections since platform launch</span>
            <div style={{ width: 1, height: 20, background: '#1e293b' }} />
            <span style={{ fontSize: 13, color: '#64748b', fontFamily: 'Inter,sans-serif' }}><strong style={{ color: '#60a5fa' }}>48h</strong> average DDS delivery time</span>
          </div>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRICING
      ══════════════════════════════════════════════════════ */}
      <section id="pricing" style={{ background: 'linear-gradient(180deg,#f7faff 0%,#fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#059669', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Pricing</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>Start free. Scale as you grow.</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>No credit card required to start. Cancel anytime.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, maxWidth: 980, margin: '0 auto', alignItems: 'start' }} className="nx-pricing">
            {[
              { name: 'Free', price: '₹0', period: 'forever', desc: 'Try NatureXpress with a small export batch', cta: 'Start Free — No card', href: '/signup', ctaBg: '#f1f5f9', ctaColor: '#1a56db', ctaBdr: '1px solid #bfdbfe', bg: '#fff', bdr: '#e2e8f0', dark: false, popular: false, features: ['3 shipments', '50 farmers total', '10 satellite checks', '3 DDS statements', 'Farm map view', 'Basic compliance dashboard', 'CSV export'], locked: ['Bulk CSV import', 'AI Compliance Advisor', 'Compliance certificate PDF', 'Supplier portal'] },
              { name: 'Pro', price: '₹4,999', period: '/month', desc: 'For growing exporters with regular EU shipments', cta: 'Start Pro Free Trial', href: '/signup?plan=pro', ctaBg: 'linear-gradient(135deg,#1a56db,#3b82f6)', ctaColor: '#fff', ctaBdr: 'none', bg: 'linear-gradient(155deg,#0d1f4e,#162d75)', bdr: 'rgba(59,130,246,0.4)', dark: true, popular: true, features: ['200 shipments', '5,000 farmers total', '2,000 satellite checks', '200 DDS statements', 'Bulk CSV import', 'AI Compliance Advisor (Claude)', 'Compliance certificate PDF', 'Supplier portal', 'Priority support'], locked: [] },
              { name: 'Enterprise', price: 'Custom', period: '', desc: 'For large exporters and compliance teams', cta: 'Contact Sales', href: 'mailto:sales@naturexpress.in', ctaBg: '#fff7ed', ctaColor: '#d97706', ctaBdr: '1px solid #fde68a', bg: '#fffbeb', bdr: '#fde68a', dark: false, popular: false, features: ['Unlimited shipments', 'Unlimited farmers', 'Unlimited satellite checks', 'Custom integrations', 'Dedicated account manager', 'SLA guarantee', 'Audit-ready reports', 'White-label option'], locked: [] },
            ].map(plan => (
              <div key={plan.name} style={{ background: plan.bg, border: `2px solid ${plan.bdr}`, borderRadius: 22, padding: 'clamp(22px,2.5vw,30px)', position: 'relative', boxShadow: plan.popular ? '0 20px 64px rgba(26,86,219,0.25)' : '0 2px 16px rgba(0,0,0,0.05)', transform: plan.popular ? 'scale(1.04)' : 'none' }}>
                {plan.popular && (
                  <div style={{ position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(90deg,#1a56db,#7c3aed)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '6px 18px', borderRadius: '0 0 14px 14px', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', fontFamily: 'Inter,sans-serif' }}>Most Popular</div>
                )}
                <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: plan.dark ? '#60a5fa' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em', fontFamily: 'Inter,sans-serif' }}>{plan.name}</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 8 }}>
                  <span style={{ fontFamily: 'Outfit,sans-serif', fontSize: 34, fontWeight: 900, color: plan.dark ? '#fff' : '#0f172a', letterSpacing: '-0.03em' }}>{plan.price}</span>
                  {plan.period && <span style={{ fontSize: 13, color: plan.dark ? '#93c5fd' : '#94a3b8', fontFamily: 'Inter,sans-serif' }}>{plan.period}</span>}
                </div>
                <p style={{ fontSize: 13, color: plan.dark ? '#93c5fd' : '#64748b', margin: '0 0 22px', lineHeight: 1.55, fontFamily: 'Inter,sans-serif' }}>{plan.desc}</p>
                <a href={plan.href} style={{ display: 'block', textAlign: 'center', padding: '12px', background: plan.ctaBg, color: plan.ctaColor, borderRadius: 12, fontSize: 13, fontWeight: 700, textDecoration: 'none', border: plan.ctaBdr, marginBottom: 22, boxShadow: plan.popular ? '0 4px 16px rgba(26,86,219,0.45)' : 'none', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}>{plan.cta}</a>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ color: plan.dark ? '#4ade80' : '#22c55e', flexShrink: 0, marginTop: 1 }}><Icon.Check /></div>
                      <span style={{ fontSize: 12, color: plan.dark ? '#bfdbfe' : '#374151', lineHeight: 1.5, fontFamily: 'Inter,sans-serif' }}>{f}</span>
                    </div>
                  ))}
                  {plan.locked.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ color: '#cbd5e1', flexShrink: 0, marginTop: 1 }}><Icon.Lock /></div>
                      <span style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, fontFamily: 'Inter,sans-serif' }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          SECURITY & COMPLIANCE — Enterprise trust layer
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#0f172a', padding: 'clamp(56px,7vw,80px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#94a3b8', background: 'rgba(148,163,184,0.1)', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Security & Compliance</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3.2vw,40px)', fontWeight: 800, color: '#fff', margin: '0 0 14px', letterSpacing: '-0.03em' }}>Enterprise-grade infrastructure</h2>
            <p style={{ fontSize: 15, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>Built for the compliance requirements of EU-regulated trade. Auditable, encrypted, and GDPR-aligned from day one.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 2 }} className="nx-two-col nx-reveal">
            {[
              {
                icon: (
                  <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    <polyline points="9 12 11 14 15 10"/>
                  </svg>
                ),
                color: '#22c55e', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.18)',
                title: 'SOC-Ready Infrastructure',
                points: ['AES-256 encryption at rest and in transit', 'Role-based access control (RBAC)', 'Full audit trail for every data change', 'Supabase hosted on AWS ap-south-1'],
              },
              {
                icon: (
                  <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    <circle cx="12" cy="16" r="1" fill="currentColor"/>
                  </svg>
                ),
                color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.18)',
                title: 'GDPR Aligned',
                points: ['Data never sold or shared with third parties', 'Right to deletion & data portability', 'EU data residency options available', 'Privacy by design — minimal data collection'],
              },
              {
                icon: (
                  <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                    <polyline points="10 9 9 9 8 9"/>
                  </svg>
                ),
                color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.18)',
                title: 'Audit Logs for EU Regulators',
                points: ['Immutable log of every satellite check', 'Timestamped DDS creation & submission', 'Exportable audit report in PDF/JSON', 'EU Reg. 2023/1115 Article 9 compliant'],
              },
            ].map(card => (
              <div key={card.title} style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${card.border}`, borderRadius: 20, padding: 'clamp(24px,2.5vw,32px)' }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: card.bg, border: `1px solid ${card.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: card.color, marginBottom: 18 }}>
                  {card.icon}
                </div>
                <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: '#fff', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}>{card.title}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {card.points.map(pt => (
                    <div key={pt} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: card.bg, border: `1px solid ${card.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2, color: card.color }}>
                        <svg width="8" height="8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      </div>
                      <span style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6, fontFamily: 'Inter,sans-serif' }}>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {/* Trust badges strip */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 36 }} className="nx-reveal">
            {[
              { icon: '🇪🇺', label: 'EU Reg. 2023/1115' },
              { icon: '🔒', label: 'AES-256 Encrypted' },
              { icon: '🛡️', label: 'GDPR Aligned' },
              { icon: '📋', label: 'Audit Ready' },
              { icon: '☁️', label: 'AWS ap-south-1' },
            ].map(t => (
              <div key={t.label} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: '7px 14px' }}>
                <span style={{ fontSize: 13 }}>{t.icon}</span>
                <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600, fontFamily: 'Inter,sans-serif' }}>{t.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FAQ
      ══════════════════════════════════════════════════════ */}
      <section id="faq" style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }} className="nx-reveal">
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>FAQ</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.03em' }}>Questions Indian exporters ask us</h2>
            <p style={{ fontSize: 16, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>Everything you need to know before getting started.</p>
          </div>
          <div style={{ background: '#fff', borderRadius: 20, padding: '4px 28px 4px', border: '1px solid #e8ecf4', boxShadow: '0 4px 24px rgba(0,0,0,0.05)' }}>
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
          FINAL CTA
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 40%,#1e3fa3 75%,#2563eb 100%)', padding: 'clamp(72px,10vw,110px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '80%', maxWidth: 800, height: '200%', background: 'radial-gradient(ellipse, rgba(96,165,250,0.15) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1.5px, transparent 1.5px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', maxWidth: 660, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.38)', borderRadius: 100, padding: '8px 18px', marginBottom: 30 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', animation: 'nx-pulse 2s ease infinite', flexShrink: 0 }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.07em', fontFamily: 'Inter,sans-serif' }}>EUDR enforcement is active now — don&apos;t wait</span>
          </div>
          <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(28px,4.5vw,52px)', fontWeight: 900, color: '#fff', margin: '0 0 20px', letterSpacing: '-0.04em', lineHeight: 1.08 }}>
            Don&apos;t lose your EU market access.<br />
            <span style={{ background: 'linear-gradient(90deg,#93c5fd,#38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Your first shipment is free.
            </span>
          </h2>
          <p style={{ fontSize: 17, color: '#bfdbfe', margin: '0 0 40px', lineHeight: 1.75, fontFamily: 'Inter,sans-serif' }}>
            Join Indian coffee exporters who have made EUDR compliance fast, simple, and fully audit-ready. Start with 3 free shipments — no credit card, no commitment.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
            <a href="/signup"
              style={{ padding: '15px 34px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 14, fontSize: 16, fontWeight: 700, textDecoration: 'none', boxShadow: '0 8px 32px rgba(26,86,219,0.6)', display: 'inline-flex', alignItems: 'center', gap: 9, transition: 'all 0.2s', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em' }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 12px 40px rgba(26,86,219,0.7)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 8px 32px rgba(26,86,219,0.6)'; }}>
              Start Free Compliance Check <Icon.Arrow />
            </a>
            <a href="mailto:sales@naturexpress.in"
              style={{ padding: '15px 26px', background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 14, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.22)', backdropFilter: 'blur(8px)', fontFamily: 'Inter,sans-serif' }}>
              Talk to Our Team
            </a>
          </div>
          <p style={{ fontSize: 12, color: '#93c5fd', margin: 0, fontFamily: 'Inter,sans-serif' }}>Free · No credit card · 3 shipments · Setup in 5 minutes</p>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          FOOTER — Enterprise-grade, fully functional links
      ══════════════════════════════════════════════════════ */}
      <footer style={{ background: '#070e1a', padding: 'clamp(48px,6vw,72px) clamp(16px,4vw,48px) 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>

          {/* Main grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '2.4fr 1fr 1fr 1fr', gap: 48, paddingBottom: 48, borderBottom: '1px solid #1e293b' }} className="nx-footer-grid">

            {/* ── Left column: brand + contact + trust ── */}
            <div>
              <img src="/images/naturexpress-eudr-logo.png" alt="NatureXpress EUDR" width={156} height={38}
                style={{ height: 38, width: 'auto', marginBottom: 16, filter: 'brightness(0) invert(1)', opacity: 0.85, display: 'block' }}
                onError={e => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                  const fallback = img.nextSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'block';
                }} />
              <span style={{ display: 'none', fontSize: 18, fontWeight: 800, color: '#e2e8f0', letterSpacing: '-0.02em', fontFamily: "'Outfit',sans-serif", marginBottom: 16 }}>
                NatureXpress EUDR
              </span>

              <p style={{ fontSize: 13, lineHeight: 1.75, color: '#475569', margin: '0 0 20px', maxWidth: 290, fontFamily: 'Inter,sans-serif' }}>
                Enabling frictionless global trade through EUDR compliance intelligence. Built for Indian coffee, cocoa, and soy exporters.
              </p>

              {/* Company + address */}
              <p style={{ fontSize: 11, fontWeight: 600, color: '#334155', margin: '0 0 4px', fontFamily: 'Inter,sans-serif', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Pratwi Solutions Pvt. Ltd. (NatureXpress)</p>
              <p style={{ fontSize: 12, color: '#334155', margin: '0 0 16px', fontFamily: 'Inter,sans-serif', lineHeight: 1.6 }}>
                Vijay Nagar, Indore<br />Madhya Pradesh 452010, India
              </p>

              {/* Founder direct contact */}
              <div style={{ background: 'rgba(26,86,219,0.07)', border: '1px solid rgba(26,86,219,0.18)', borderRadius: 10, padding: '10px 14px', marginBottom: 20, display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: 'Inter,sans-serif' }}>Founder Direct Contact</span>
                <a href="tel:+918077170715"
                  style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', textDecoration: 'none', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 7 }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#e2e8f0'; }}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#3b82f6', flexShrink: 0 }}>
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.72a16 16 0 0 0 6.37 6.37l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  +91 80771 70715
                </a>
                <span style={{ fontSize: 10, color: '#334155', fontFamily: 'Inter,sans-serif' }}>Mon–Sat, 9am–7pm IST</span>
              </div>

              {/* Trust badges — SVG icons + hover */}
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {([
                  {
                    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
                    text: 'AES-256',
                  },
                  {
                    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
                    text: 'GDPR',
                  },
                  {
                    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
                    text: 'EU 2023/1115',
                  },
                ] as Array<{icon: React.ReactNode; text: string}>).map(b => (
                  <span key={b.text}
                    style={{ fontSize: 10, color: '#475569', background: '#0f172a', padding: '5px 10px', borderRadius: 7, border: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'Inter,sans-serif', cursor: 'default', transition: 'border-color 0.15s, color 0.15s' }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#334155'; el.style.color = '#93c5fd'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#1e293b'; el.style.color = '#475569'; }}>
                    {b.icon} {b.text}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Link columns ── */}
            {([
              {
                title: 'Platform',
                links: [
                  { label: 'Features',        href: '/#platform' },
                  { label: 'How It Works',    href: '/#how-it-works' },
                  { label: 'EUDR Compliance', href: '/#faq' },
                  { label: 'Pricing',         href: '/#pricing' },
                  { label: 'Request Demo',    href: 'mailto:sales@naturexpress.in?subject=Demo%20Request' },
                ],
              },
              {
                title: 'Company',
                links: [
                  { label: 'About Us',          href: '/about' },
                  { label: 'Privacy Policy',    href: '/privacy' },
                  { label: 'Terms & Conditions',href: '/terms' },
                  { label: 'Refund Policy',     href: '/refund' },
                  { label: 'Contact',           href: '/contact' },
                ],
              },
              {
                title: 'Resources',
                links: [
                  { label: 'EUDR FAQ',          href: '/#faq' },
                  { label: 'How It Works',      href: '/#how-it-works' },
                  { label: 'Pricing',           href: '/#pricing' },
                  { label: 'Contact Support',   href: '/contact' },
                  { label: 'Support Email',     href: 'mailto:support@naturexpress.in' },
                ],
              },
            ] as Array<{title:string; links:Array<{label:string; href:string}>}>).map(col => (
              <div key={col.title}>
                <p style={{ fontSize: 10, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.12em', margin: '0 0 18px', fontFamily: 'Inter,sans-serif' }}>{col.title}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {col.links.map(l => (
                    <a key={l.label} href={l.href}
                      style={{ fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s', fontFamily: 'Inter,sans-serif', display: 'flex', alignItems: 'center', gap: 5 }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}>
                      {l.label}
                      {l.href.startsWith('mailto:') && (
                        <svg width="9" height="9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4, flexShrink: 0 }}>
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                        </svg>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            ))}

          </div>

          {/* ── Bottom bar ── */}
          <div style={{ padding: '20px 0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <p style={{ fontSize: 12, color: '#1e293b', margin: 0, fontFamily: 'Inter,sans-serif' }}>
              © 2026 Pratwi Solutions Private Limited. All Rights Reserved.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              {([
                {
                  icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
                  text: 'Data encrypted end-to-end',
                },
                {
                  icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>,
                  text: 'Hosted on secure infrastructure',
                },
              ] as Array<{icon:React.ReactNode; text:string}>).map(item => (
                <span key={item.text} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#1e293b', fontFamily: 'Inter,sans-serif' }}>
                  <span style={{ color: '#334155' }}>{item.icon}</span>
                  {item.text}
                </span>
              ))}
            </div>
          </div>

        </div>
      </footer>

      {/* ══════════════════════════════════════════════════════
          GLOBAL STYLES
      ══════════════════════════════════════════════════════ */}
      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }

        @keyframes nx-pulse {
          0%,100% { box-shadow:0 0 0 0 rgba(239,68,68,0.55); }
          50%      { box-shadow:0 0 0 8px rgba(239,68,68,0); }
        }
        @keyframes nx-spin { to { transform:rotate(360deg); } }
        @keyframes nx-blob-1 {
          0%,100% { transform:translate(0,0) scale(1); }
          33%     { transform:translate(-48px,36px) scale(1.07); }
          66%     { transform:translate(28px,-22px) scale(0.94); }
        }
        @keyframes nx-blob-2 {
          0%,100% { transform:translate(0,0) scale(1); }
          40%     { transform:translate(52px,-44px) scale(1.09); }
          75%     { transform:translate(-32px,26px) scale(0.93); }
        }

        /* Scroll reveal */
        .nx-reveal   { opacity:0; transform:translateY(24px); transition:opacity 0.65s ease, transform 0.65s ease; }
        .nx-revealed { opacity:1; transform:none; }

        /* How It Works connector — scaleX draw animation */
        .nx-conn-anim       { transform:scaleX(0); transform-origin:left center; transition:transform 1.4s cubic-bezier(0.22,1,0.36,1); }
        .nx-conn-anim.nx-conn-ready { transform:scaleX(1); }

        /* Desktop default */
        .nx-desk   { display:flex !important; }
        .nx-mob    { display:none !important; }
        .nx-conn   { display:block; }

        /* Tablet */
        @media (max-width:1023px) {
          .nx-desk             { display:none !important; }
          .nx-mob              { display:flex !important; }
          .nx-hero-grid        { grid-template-columns:1fr !important; }
          .nx-hero-card        { margin-top:32px; width:100%; }
          .nx-conn             { display:none !important; }
          .nx-steps            { grid-template-columns:1fr 1fr !important; gap:28px !important; }
          .nx-footer-grid      { grid-template-columns:1fr 1fr !important; }
          .nx-pricing          { grid-template-columns:1fr !important; max-width:440px !important; }
          .nx-mock-sidebar     { display:none !important; }
          .nx-mock-kpis        { grid-template-columns:1fr 1fr !important; }
          .nx-testimonials-grid{ grid-template-columns:1fr 1fr !important; }
        }

        /* Mobile */
        @media (max-width:767px) {
          .nx-two-col           { grid-template-columns:1fr !important; }
          .nx-feature-grid      { grid-template-columns:1fr !important; }
          .nx-stats             { grid-template-columns:1fr 1fr !important; }
          .nx-steps             { grid-template-columns:1fr !important; }
          .nx-footer-grid       { grid-template-columns:1fr !important; }
          .nx-mock-kpis         { grid-template-columns:1fr 1fr !important; }
          .nx-testimonials-grid { grid-template-columns:1fr !important; }
        }
      `}</style>

    </div>
  );
}
