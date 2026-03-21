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

  // Inject layout padding escape + Google Fonts
  useEffect(() => {
    const id = 'nx-escape';
    if (!document.getElementById(id)) {
      const s = document.createElement('style');
      s.id = id;
      s.textContent = `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700&display=swap');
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

  const nlColor = scrolled ? '#374151' : '#cbd5e1';

  return (
    <div style={ESCAPE}>

      {/* ══════════════════════════════════════════════════════
          URGENCY BANNER
      ══════════════════════════════════════════════════════ */}
      <div style={{ background: 'linear-gradient(90deg,#7f1d1d,#991b1b,#b91c1c)', padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', textAlign: 'center' }}>
        <svg width="14" height="14" fill="#fca5a5" viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13" stroke="#fca5a5" strokeWidth="2"/><line x1="12" y1="17" x2="12.01" y2="17" stroke="#fca5a5" strokeWidth="2"/></svg>
        <p style={{ margin: 0, fontSize: 12, color: '#fff', fontWeight: 500, lineHeight: 1.5, fontFamily: 'inherit' }}>
          <strong>EUDR enforcement is now active.</strong> EU customs are rejecting coffee shipments without a verified DDS.{' '}
          <a href="/signup" style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'underline' }}>Get compliant free →</a>
        </p>
      </div>

      {/* ══════════════════════════════════════════════════════
          NAVBAR
      ══════════════════════════════════════════════════════ */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 200, height: 68, display: 'flex', alignItems: 'center', padding: '0 clamp(16px,4vw,48px)', background: scrolled ? 'rgba(255,255,255,0.97)' : 'transparent', backdropFilter: scrolled ? 'blur(20px)' : 'none', WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none', borderBottom: scrolled ? '1px solid #e2e8f0' : '1px solid transparent', boxShadow: scrolled ? '0 1px 28px rgba(10,22,40,0.08)' : 'none', transition: 'all 0.3s ease' }}>
        <div style={{ maxWidth: 1280, width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo — recommended size: 160×44px for visual balance */}
          <a href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <img
              src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png"
              alt="NatureXpress EUDR"
              style={{ height: 44, width: 'auto', objectFit: 'contain', filter: scrolled ? 'none' : 'brightness(0) invert(1)', transition: 'filter 0.3s' }}
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const span = document.createElement('span');
                span.textContent = 'NatureXpress EUDR';
                span.style.cssText = `font-size:17px;font-weight:800;letter-spacing:-0.02em;color:${scrolled ? '#0f172a' : '#fff'};font-family:Outfit,sans-serif`;
                (e.currentTarget as HTMLImageElement).parentNode?.appendChild(span);
              }}
            />
          </a>

          {/* Desktop nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }} className="nx-desk">
            {NAV.map(l => (
              <a key={l.label} href={l.href}
                style={{ fontSize: 14, fontWeight: 500, color: nlColor, textDecoration: 'none', transition: 'color 0.15s', letterSpacing: '-0.01em' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#1a56db'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = nlColor; }}>
                {l.label}
              </a>
            ))}
          </div>

          {/* Desktop CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="nx-desk">
            <a href="/login"
              style={{ fontSize: 13, fontWeight: 600, color: scrolled ? '#1a56db' : '#e2e8f0', textDecoration: 'none', padding: '8px 18px', borderRadius: 10, border: `1px solid ${scrolled ? '#bfdbfe' : 'rgba(255,255,255,0.22)'}`, background: scrolled ? '#eff6ff' : 'rgba(255,255,255,0.07)', transition: 'all 0.15s' }}>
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
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8, color: scrolled ? '#0f172a' : '#fff', display: 'none' }}>
            {mobileOpen ? <Icon.X /> : <Icon.Menu />}
          </button>
        </div>
      </nav>

      {/* Mobile menu backdrop */}
      {mobileOpen && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 198 }} onClick={() => setMobileOpen(false)} />}
      {mobileOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, background: '#fff', zIndex: 199, padding: '20px 24px 28px', boxShadow: '0 16px 56px rgba(0,0,0,0.2)', borderRadius: '0 0 24px 24px', display: 'flex', flexDirection: 'column', gap: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
            <img src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png" alt="NatureXpress" style={{ height: 36 }} />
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
        <div style={{ position: 'absolute', top: '-10%', right: '-8%', width: 680, height: 680, borderRadius: '50%', background: 'radial-gradient(circle at 40% 40%, rgba(96,165,250,0.22) 0%, transparent 70%)', pointerEvents: 'none', filter: 'blur(1px)' }} />
        <div style={{ position: 'absolute', bottom: '-20%', left: '-10%', width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.14) 0%, transparent 65%)', pointerEvents: 'none', filter: 'blur(2px)' }} />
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
          STATS BAR
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '36px clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 28, fontFamily: 'Inter,sans-serif' }}>
            Trusted by Indian coffee exporters · Karnataka · Kerala · Coorg · Chikmagalur · Wayanad
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0 }} className="nx-stats">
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
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>The Problem You&apos;re Facing</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>Most Indian exporters are doing this wrong</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: '0 auto', maxWidth: 540, lineHeight: 1.7, fontFamily: 'Inter,sans-serif' }}>EU customs is now the moment of truth — no DDS, no entry.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }} className="nx-two-col">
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
      <section style={{ background: '#fff', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Everything You Need</span>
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
          HOW IT WORKS — crisp SVG icons in circles
      ══════════════════════════════════════════════════════ */}
      <section id="how-it-works" style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>How It Works</span>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,44px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.03em' }}>From data upload to EU submission in 4 steps</h2>
            <p style={{ fontSize: 17, color: '#64748b', margin: 0, fontFamily: 'Inter,sans-serif' }}>The fastest path from your Excel sheet to a TRACES NT-ready compliance package.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0, position: 'relative' }} className="nx-steps">
            {/* Connector */}
            <div className="nx-conn" style={{ position: 'absolute', top: 40, left: '12.5%', right: '12.5%', height: 2, background: 'linear-gradient(90deg,#1a56db,#7c3aed,#0ea5e9,#16a34a)', zIndex: 0, borderRadius: 2 }} />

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
          TESTIMONIAL
      ══════════════════════════════════════════════════════ */}
      <section style={{ background: '#1a56db', padding: 'clamp(48px,6vw,72px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 20, opacity: 0.6 }}>&ldquo;</div>
          <p style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(18px,2.5vw,26px)', fontWeight: 600, color: '#fff', lineHeight: 1.55, margin: '0 0 28px', letterSpacing: '-0.01em' }}>
            "We used to spend 3 weeks collecting GPS coordinates from our 180 farmers over WhatsApp. With NatureXpress, we uploaded our CSV on Monday and had our TRACES NT XML by Wednesday. Our EU buyers were impressed by the satellite-verified certificate."
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>☕</div>
            <div style={{ textAlign: 'left' }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>Rajesh Hegde</p>
              <p style={{ margin: 0, fontSize: 12, color: '#bfdbfe', fontFamily: 'Inter,sans-serif' }}>Director, Coorg Specialty Coffee Exports · Karnataka</p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════
          PRICING
      ══════════════════════════════════════════════════════ */}
      <section id="pricing" style={{ background: '#fff', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>Pricing</span>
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
          FAQ
      ══════════════════════════════════════════════════════ */}
      <section id="faq" style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(64px,8vw,96px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 16px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Inter,sans-serif' }}>FAQ</span>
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
          FOOTER
      ══════════════════════════════════════════════════════ */}
      <footer style={{ background: '#070e1a', padding: 'clamp(48px,6vw,68px) clamp(16px,4vw,48px) 28px' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2.2fr 1fr 1fr 1fr', gap: 44, paddingBottom: 44, borderBottom: '1px solid #1e293b' }} className="nx-footer-grid">
            <div>
              <img src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png" alt="NatureXpress EUDR" style={{ height: 38, marginBottom: 18, filter: 'brightness(0) invert(1)', opacity: 0.88 }} onError={e => { (e.currentTarget as HTMLElement).style.display = 'none'; }} />
              <p style={{ fontSize: 13, lineHeight: 1.75, color: '#475569', margin: '0 0 18px', maxWidth: 280, fontFamily: 'Inter,sans-serif' }}>
                Enabling frictionless global trade through EUDR compliance intelligence. Built for Indian exporters.
              </p>
              <p style={{ fontSize: 11, color: '#334155', margin: '0 0 3px', fontFamily: 'Inter,sans-serif' }}>Pratwi Solutions Private Limited (NatureXpress)</p>
              <p style={{ fontSize: 11, color: '#334155', margin: '0 0 16px', fontFamily: 'Inter,sans-serif' }}>Subhash Nagar, LB — Indore, MP — India</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { icon: '🔒', text: 'AES-256 Encrypted' },
                  { icon: '🛡️', text: 'GDPR Compliant' },
                  { icon: '🇪🇺', text: 'EU Reg. 2023/1115' },
                ].map(t => (
                  <span key={t.text} style={{ fontSize: 10, color: '#475569', background: '#0f172a', padding: '5px 10px', borderRadius: 7, border: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'Inter,sans-serif' }}>{t.icon} {t.text}</span>
                ))}
              </div>
            </div>
            {[
              { title: 'Platform',  links: ['Features', 'How It Works', 'EUDR Compliance', 'Request Demo', 'Pricing'] },
              { title: 'Company',   links: ['Privacy Policy', 'Terms & Conditions', 'Support', 'Legal', 'Blog'] },
              { title: 'Resources', links: ['EUDR Guide', 'DDS Tutorial', 'TRACES NT Help', 'Satellite FAQ', 'API Docs'] },
            ].map(col => (
              <div key={col.title}>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 18px', fontFamily: 'Inter,sans-serif' }}>{col.title}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                  {col.links.map(l => (
                    <a key={l} href="#" style={{ fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s', fontFamily: 'Inter,sans-serif' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}>{l}</a>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <p style={{ fontSize: 12, color: '#334155', margin: 0, fontFamily: 'Inter,sans-serif' }}>© 2026 Pratwi Solutions Private Limited. All Rights Reserved.</p>
            <div style={{ display: 'flex', gap: 16 }}>
              {['Data encrypted end-to-end', 'Hosted on secure infrastructure'].map(t => (
                <span key={t} style={{ fontSize: 11, color: '#334155', fontFamily: 'Inter,sans-serif' }}>✓ {t}</span>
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

        /* Desktop default */
        .nx-desk   { display:flex !important; }
        .nx-mob    { display:none !important; }
        .nx-conn   { display:block; }

        /* Tablet */
        @media (max-width:1023px) {
          .nx-desk       { display:none !important; }
          .nx-mob        { display:flex !important; }
          .nx-hero-grid  { grid-template-columns:1fr !important; }
          .nx-hero-card  { display:none !important; }
          .nx-conn       { display:none !important; }
          .nx-steps      { grid-template-columns:1fr 1fr !important; gap:28px !important; }
          .nx-footer-grid { grid-template-columns:1fr 1fr !important; }
          .nx-pricing    { grid-template-columns:1fr !important; max-width:440px !important; }
        }

        /* Mobile */
        @media (max-width:767px) {
          .nx-two-col     { grid-template-columns:1fr !important; }
          .nx-feature-grid { grid-template-columns:1fr !important; }
          .nx-stats       { grid-template-columns:1fr 1fr !important; }
          .nx-steps       { grid-template-columns:1fr !important; }
          .nx-footer-grid { grid-template-columns:1fr !important; }
        }
      `}</style>

    </div>
  );
}
