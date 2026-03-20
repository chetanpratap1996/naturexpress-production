'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// ─── Sidebar / topbar offset escape ──────────────────────────────────────────
// layout.tsx sets: padding-left:220px (desktop), padding-top:56px (mobile)
// We must undo both without touching layout — dashboard must remain unaffected.
const ESCAPE: React.CSSProperties = {
  position: 'relative',
  marginLeft: 'var(--nx-ml, 0px)',
  marginTop: 'var(--nx-mt, 0px)',
  width: 'var(--nx-w, 100%)',
  minHeight: '100vh',
};

// ─── Animated counter on scroll ──────────────────────────────────────────────
function Counter({ to, suffix = '', decimals = 0 }: { to: number; suffix?: string; decimals?: number }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const fired = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !fired.current) {
        fired.current = true;
        const start = performance.now();
        const dur = 1800;
        const tick = (now: number) => {
          const t = Math.min((now - start) / dur, 1);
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
    <div style={{ borderBottom: '1px solid #e2e8f0', overflow: 'hidden' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 16 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{q}</span>
        <span style={{ fontSize: 22, color: '#1a56db', flexShrink: 0, lineHeight: 1, transition: 'transform 0.25s', transform: open ? 'rotate(45deg)' : 'none', display: 'inline-block' }}>+</span>
      </button>
      <div style={{ maxHeight: open ? 400 : 0, overflow: 'hidden', transition: 'max-height 0.3s ease' }}>
        <p style={{ margin: '0 0 20px', fontSize: 14, color: '#475569', lineHeight: 1.75 }}>{a}</p>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function LandingClient() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');

  // Handle scroll for nav styling
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape layout padding via CSS custom properties injected once
  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'nx-landing-escape';
    style.textContent = `
      @media (max-width: 1023px) {
        :root { --nx-mt: -56px; --nx-ml: 0px; --nx-w: 100%; }
      }
      @media (min-width: 1024px) {
        :root { --nx-mt: 0px; --nx-ml: -220px; --nx-w: calc(100% + 220px); }
      }
    `;
    if (!document.getElementById('nx-landing-escape')) {
      document.head.appendChild(style);
    }
    return () => {
      // Reset on unmount (back to app)
      const el = document.getElementById('nx-landing-escape');
      if (el) el.remove();
    };
  }, []);

  const goSignup = useCallback(() => {
    const dest = email.trim() ? `/signup?email=${encodeURIComponent(email.trim())}` : '/signup';
    router.push(dest);
  }, [email, router]);

  const NAV_LINKS = [
    { label: 'Platform', href: '#platform' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <div style={ESCAPE}>

      {/* ══════ URGENCY BANNER ══════════════════════════════════════════════════ */}
      <div style={{ background: 'linear-gradient(90deg,#991b1b,#b91c1c,#dc2626)', padding: '10px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap', textAlign: 'center' }}>
        <span style={{ fontSize: 15 }}>⚠️</span>
        <p style={{ margin: 0, fontSize: 13, color: '#fff', fontWeight: 500, lineHeight: 1.5 }}>
          <strong>EUDR enforcement is now active.</strong> EU customs are rejecting coffee shipments without a verified DDS.{' '}
          <a href="/signup" style={{ color: '#fde68a', fontWeight: 700, textDecoration: 'underline' }}>Get compliant free →</a>
        </p>
      </div>

      {/* ══════ NAVBAR ══════════════════════════════════════════════════════════ */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 200, background: scrolled ? 'rgba(255,255,255,0.97)' : 'rgba(255,255,255,0)', backdropFilter: scrolled ? 'blur(16px)' : 'none', WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none', borderBottom: scrolled ? '1px solid #e2e8f0' : '1px solid transparent', boxShadow: scrolled ? '0 1px 24px rgba(10,22,40,0.07)' : 'none', transition: 'all 0.3s ease', height: 64, display: 'flex', alignItems: 'center', padding: '0 clamp(16px, 4vw, 48px)' }}>
        <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

          {/* Logo */}
          <a href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <img
              src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png"
              alt="NatureXpress EUDR"
              style={{ height: 34, width: 'auto', objectFit: 'contain' }}
              onError={e => {
                const img = e.currentTarget;
                img.style.display = 'none';
                const span = document.createElement('span');
                span.textContent = 'NatureXpress EUDR';
                span.style.cssText = 'font-size:16px;font-weight:800;color:#0f172a;';
                img.parentNode?.appendChild(span);
              }}
            />
          </a>

          {/* Desktop links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 36 }} className="nx-desklinks">
            {NAV_LINKS.map(l => (
              <a key={l.label} href={l.href}
                style={{ fontSize: 14, fontWeight: 500, color: '#374151', textDecoration: 'none', transition: 'color 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#1a56db'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#374151'; }}>
                {l.label}
              </a>
            ))}
          </div>

          {/* Desktop CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="nx-desklinks">
            <a href="/login"
              style={{ fontSize: 13, fontWeight: 600, color: '#1a56db', textDecoration: 'none', padding: '8px 16px', borderRadius: 9, border: '1px solid #dbeafe', background: '#eff6ff', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#dbeafe'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#eff6ff'; }}>
              Log In
            </a>
            <a href="/signup"
              style={{ fontSize: 13, fontWeight: 700, color: '#fff', textDecoration: 'none', padding: '9px 20px', borderRadius: 9, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', boxShadow: '0 2px 12px rgba(26,86,219,0.32)', transition: 'all 0.15s', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-1px)'; el.style.boxShadow = '0 4px 20px rgba(26,86,219,0.45)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 2px 12px rgba(26,86,219,0.32)'; }}>
              Start Free
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </a>
          </div>

          {/* Hamburger */}
          <button onClick={() => setMobileOpen(o => !o)} className="nx-hamburger"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8, color: '#0f172a', display: 'none' }}>
            {mobileOpen
              ? <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              : <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            }
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div style={{ position: 'fixed', top: 64, left: 0, right: 0, background: '#fff', zIndex: 199, borderBottom: '1px solid #e2e8f0', padding: '16px 24px 24px', boxShadow: '0 12px 40px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {NAV_LINKS.map(l => (
            <a key={l.label} href={l.href} onClick={() => setMobileOpen(false)}
              style={{ fontSize: 16, fontWeight: 600, color: '#0f172a', textDecoration: 'none' }}>{l.label}</a>
          ))}
          <div style={{ display: 'flex', gap: 10, paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
            <a href="/login" style={{ flex: 1, textAlign: 'center', padding: '11px', border: '1px solid #dbeafe', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#1a56db', textDecoration: 'none', background: '#eff6ff' }}>Log In</a>
            <a href="/signup" style={{ flex: 1, textAlign: 'center', padding: '11px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', borderRadius: 10, fontSize: 14, fontWeight: 700, color: '#fff', textDecoration: 'none' }}>Start Free</a>
          </div>
        </div>
      )}

      {/* ══════ HERO ════════════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(150deg, #060e1e 0%, #0b1d40 35%, #0f2d6b 65%, #1a3f8f 100%)', padding: 'clamp(56px,8vw,96px) clamp(16px,4vw,48px)', minHeight: '90vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>

        {/* Background orbs */}
        <div style={{ position: 'absolute', top: '10%', right: '-5%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-15%', left: '-8%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '40px 40px', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', display: 'grid', gap: 48, alignItems: 'center', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,0.85fr)' }} className="nx-hero-grid">

          {/* ─── Left: Headlines + CTA ─── */}
          <div>
            {/* Enforcement pill */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 100, padding: '7px 16px', marginBottom: 28 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block', boxShadow: '0 0 0 0 rgba(239,68,68,0.4)', animation: 'nx-pulse 1.8s ease infinite' }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.06em', textTransform: 'uppercase' }}>EUDR Active · Dec 30, 2025 enforcement started</span>
            </div>

            <h1 style={{ fontSize: 'clamp(30px, 4.8vw, 58px)', fontWeight: 800, color: '#fff', lineHeight: 1.08, margin: '0 0 22px', letterSpacing: '-0.03em' }}>
              Your EU coffee shipments<br />
              <span style={{ position: 'relative', display: 'inline-block' }}>
                <span style={{ background: 'linear-gradient(90deg, #60a5fa 0%, #38bdf8 50%, #34d399 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  are being rejected
                </span>
              </span><br />
              without a verified DDS
            </h1>

            <p style={{ fontSize: 'clamp(15px, 1.8vw, 18px)', color: '#93c5fd', lineHeight: 1.75, margin: '0 0 36px', maxWidth: 520 }}>
              EU customs now reject coffee, cocoa, and soy without a Due Diligence Statement. NatureXpress generates yours automatically — satellite-verified, TRACES NT ready, in minutes.
            </p>

            {/* Value checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 40 }}>
              {[
                { text: 'Stop rejected shipments at EU customs', icon: '🚢' },
                { text: 'Replace your ₹50,000/month compliance consultant', icon: '💸' },
                { text: 'Upload 500 farmers via CSV, get DDS in 48 hours', icon: '⚡' },
                { text: 'Satellite-verified against Dec 2020 deforestation baseline', icon: '🛰️' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.1))', border: '1px solid rgba(34,197,94,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>{item.icon}</div>
                  <span style={{ fontSize: 14, color: '#bfdbfe', fontWeight: 500 }}>{item.text}</span>
                </div>
              ))}
            </div>

            {/* Email + CTA */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && goSignup()}
                placeholder="Enter your work email"
                style={{ flex: '1 1 200px', minWidth: 0, padding: '13px 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.07)', color: '#fff', fontSize: 14, outline: 'none', backdropFilter: 'blur(6px)' }} />
              <button onClick={goSignup}
                style={{ padding: '13px 28px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 24px rgba(26,86,219,0.45)', whiteSpace: 'nowrap', flexShrink: 0, transition: 'all 0.15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; }}>
                Get Compliant Free →
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Free forever · No credit card · 3 shipments included · Setup in 5 minutes
            </p>
          </div>

          {/* ─── Right: Quick access card ─── */}
          <div className="nx-hero-card" style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 20, padding: 'clamp(20px,3vw,32px)', boxShadow: '0 32px 80px rgba(0,0,0,0.35)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🌿</div>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#fff' }}>Access Dashboard</p>
                <p style={{ margin: 0, fontSize: 11, color: '#60a5fa' }}>Sign in to your NatureXpress account</p>
              </div>
            </div>

            {/* Tab toggle */}
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.07)', borderRadius: 10, padding: 3, marginBottom: 18 }}>
              <a href="/login" style={{ flex: 1, textAlign: 'center', padding: '8px', borderRadius: 8, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none', boxShadow: '0 2px 8px rgba(26,86,219,0.4)' }}>Log In</a>
              <a href="/signup" style={{ flex: 1, textAlign: 'center', padding: '8px', color: '#93c5fd', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>Sign Up Free</a>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#64a5c8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Work Email</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 10, padding: '11px 14px' }}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#60a5fa" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: 13, minWidth: 0 }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: '#64a5c8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>Password</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 10, padding: '11px 14px' }}>
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#60a5fa" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  <input type="password" placeholder="••••••••"
                    style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#fff', fontSize: 13, minWidth: 0 }} />
                </div>
              </div>
            </div>

            <a href="/login"
              style={{ display: 'block', textAlign: 'center', padding: '12px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 12, fontSize: 14, fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 16px rgba(26,86,219,0.4)', marginBottom: 12 }}>
              Access Dashboard →
            </a>
            <a href="/signup"
              style={{ display: 'block', textAlign: 'center', padding: '10px', background: 'rgba(255,255,255,0.06)', color: '#93c5fd', borderRadius: 12, fontSize: 13, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.1)', marginBottom: 14 }}>
              Create free account — no credit card
            </a>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
              {['🔒 AES-256', '🛡️ GDPR', '🚫 Data never sold'].map(t => (
                <span key={t} style={{ fontSize: 10, color: '#60a5fa', fontWeight: 500 }}>{t}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════ STATS BAR ═══════════════════════════════════════════════════════ */}
      <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '36px clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 28, margin: '0 0 28px' }}>
            Trusted by Indian coffee exporters · Karnataka · Kerala · Coorg · Chikmagalur · Wayanad
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 0 }} className="nx-stats-grid">
            {[
              { val: 1200, suffix: '+', label: 'Farmers Verified', icon: '🌱', decimals: 0 },
              { val: 340,  suffix: '+', label: 'DDS Generated',    icon: '📋', decimals: 0 },
              { val: 98.6, suffix: '%', label: 'Compliance Rate',  icon: '✅', decimals: 1 },
              { val: 27,   suffix: '',  label: 'EU Member States', icon: '🌍', decimals: 0 },
            ].map((s, i) => (
              <div key={s.label} style={{ textAlign: 'center', padding: '8px 16px', borderRight: i < 3 ? '1px solid #f1f5f9' : 'none' }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: '#1a56db', letterSpacing: '-0.03em', lineHeight: 1 }}>
                  <Counter to={s.val} suffix={s.suffix} decimals={s.decimals} />
                </div>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 4 }}>
                  {s.icon} {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ PAIN vs SOLUTION ════════════════════════════════════════════════ */}
      <section id="platform" style={{ background: '#f8faff', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>The Problem You're Facing</span>
            <h2 style={{ fontSize: 'clamp(24px,3.5vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.02em' }}>
              Most Indian exporters are doing this wrong
            </h2>
            <p style={{ fontSize: 16, color: '#64748b', margin: 0, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.7 }}>
              And EU customs is now the moment of truth — no DDS, no entry.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }} className="nx-two-col">

            {/* Before column */}
            <div style={{ background: '#fff', border: '2px solid #fecaca', borderRadius: 18, padding: 'clamp(20px,3vw,32px)', boxShadow: '0 2px 16px rgba(239,68,68,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #fee2e2' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>😰</div>
                <div>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#b91c1c' }}>Without NatureXpress</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>Manual · slow · expensive · risky</p>
                </div>
              </div>
              {[
                ['📱', 'WhatsApp coordination', 'Collecting GPS from 200+ farmers one by one, constantly lost in group chats'],
                ['📊', 'Excel nightmares', 'Manually tracking farm plots, no validation, easy to miss EUDR requirements'],
                ['💸', '₹50k/month consultant', 'Still misses EUDR specifics, slow turnaround, can\'t handle satellite verification'],
                ['⏳', '2–4 weeks per DDS', 'By the time you file, shipment is delayed. EU buyer relationship at risk.'],
                ['🚫', 'Customs rejection', 'Shipment held at port. Demurrage costs. EU buyer moves to another supplier.'],
                ['😤', 'Compliance panic', '"What is TRACES NT? What format does the XML need to be? Where do I upload?"'],
              ].map(([icon, title, desc]) => (
                <div key={title as string} style={{ display: 'flex', gap: 14, padding: '13px 0', borderBottom: '1px solid #fff5f5' }}>
                  <span style={{ fontSize: 18, flexShrink: 0, marginTop: 2 }}>{icon}</span>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#374151' }}>{title as string}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>{desc as string}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* After column */}
            <div style={{ background: 'linear-gradient(150deg,#060e1e,#0b1d40,#0f2d6b)', border: '2px solid rgba(59,130,246,0.3)', borderRadius: 18, padding: 'clamp(20px,3vw,32px)', boxShadow: '0 12px 48px rgba(26,86,219,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🚀</div>
                <div>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#fff' }}>With NatureXpress</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#60a5fa' }}>Automated · fast · audit-ready</p>
                </div>
              </div>
              {[
                ['📤', 'Bulk CSV upload', 'Import 500 farmers with GPS coordinates in 2 minutes. Auto-validated.'],
                ['🛰️', 'Satellite verified', 'Every farm plot checked against Sentinel-2 imagery at the Dec 2020 baseline.'],
                ['₹0', 'No consultant needed', 'Platform handles all EUDR requirements. Free for 3 shipments, Pro from ₹4,999/mo.'],
                ['⚡', '48-hour turnaround', 'Upload CSV Monday morning. TRACES NT XML ready by Tuesday.'],
                ['✅', 'Customs cleared', 'EU buyers receive your compliance certificate with QR code. Trust built.'],
                ['🤝', 'EU buyer confidence', '"Our supplier sends satellite-verified DDS. Zero compliance risk." — Your EU buyer.'],
              ].map(([icon, title, desc]) => (
                <div key={title as string} style={{ display: 'flex', gap: 14, padding: '13px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontSize: 18, flexShrink: 0, marginTop: 2 }}>{icon}</span>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>{title as string}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#93c5fd', lineHeight: 1.5 }}>{desc as string}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════ FEATURES ════════════════════════════════════════════════════════ */}
      <section style={{ background: '#fff', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>Everything You Need</span>
            <h2 style={{ fontSize: 'clamp(24px,3.5vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.02em' }}>
              One platform. Farm to EU customs.
            </h2>
            <p style={{ fontSize: 16, color: '#64748b', margin: 0 }}>Built specifically for Indian coffee, cocoa, soy, and timber exporters.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }} className="nx-feature-grid">
            {[
              { icon: '🛰️', bg: '#eff6ff', title: 'Satellite Risk Detection', desc: 'Sentinel-2 monitoring verifies zero-deforestation per GPS polygon — traceable to the Dec 2020 cutoff with full audit evidence for EU regulators.' },
              { icon: '📍', bg: '#f0fdf4', title: 'Farm-to-Shipment Traceability', desc: 'Map individual farmers to final shipments. Manage GPS polygons, farmer IDs, and legal documentation in one compliance dashboard.' },
              { icon: '📋', bg: '#faf5ff', title: 'Auto DDS Engine', desc: 'Generate compliant Due Diligence Statements in minutes. Direct TRACES NT XML export, ready for seamless EU customs declarations.' },
              { icon: '🤖', bg: '#fff7ed', title: 'AI Compliance Advisor', desc: 'Claude AI analyses your shipment data and generates a personalised action plan — risk score, blocking issues, step-by-step remediation.' },
              { icon: '📊', bg: '#fefce8', title: 'Compliance Analytics', desc: 'Real-time dashboard with compliance rates, risk scores, and shipment status — everything auditors need in one view.' },
              { icon: '⚡', bg: '#f0fdf4', title: 'Bulk CSV Upload', desc: 'Upload hundreds of farmer records in one file. Engine validates GPS, geo-codes, and runs satellite checks automatically.' },
            ].map(f => (
              <div key={f.title}
                style={{ background: '#fafbff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '24px', transition: 'all 0.2s', cursor: 'default' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-4px)'; el.style.boxShadow = '0 12px 36px rgba(26,86,219,0.12)'; el.style.borderColor = '#bfdbfe'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = ''; el.style.borderColor = '#e2e8f0'; }}>
                <div style={{ width: 48, height: 48, background: f.bg, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 16 }}>{f.icon}</div>
                <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{f.title}</h3>
                <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ HOW IT WORKS ════════════════════════════════════════════════════ */}
      <section id="how-it-works" style={{ background: '#f8faff', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>How It Works</span>
            <h2 style={{ fontSize: 'clamp(24px,3.5vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.02em' }}>
              From data upload to EU submission in 4 steps
            </h2>
            <p style={{ fontSize: 16, color: '#64748b', margin: 0 }}>The fastest path from your Excel sheet to a TRACES NT-ready compliance package.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, position: 'relative' }} className="nx-steps-grid">
            {/* Connecting line */}
            <div className="nx-step-connector" style={{ position: 'absolute', top: 36, left: '12.5%', right: '12.5%', height: 2, background: 'linear-gradient(90deg,#1a56db,#38bdf8)', zIndex: 0, borderRadius: 2 }} />

            {[
              { num: '01', icon: '📤', color: '#1a56db', title: 'Upload Farmer Data', desc: 'Import supplier and farmer GPS data via CSV or Excel. Every coordinate validated instantly. Errors flagged before you continue.' },
              { num: '02', icon: '🛰️', color: '#0ea5e9', title: 'Satellite Verification', desc: 'Each farm plot cross-checked against Sentinel-2 imagery. Deforestation flags raised automatically. Compliant farms confirmed.' },
              { num: '03', icon: '📋', color: '#7c3aed', title: 'Generate DDS + XML', desc: 'One click generates your Due Diligence Statement and TRACES NT XML. No XML knowledge needed — we handle the format.' },
              { num: '04', icon: '✅', color: '#16a34a', title: 'Submit & Stay Compliant', desc: 'Download your package, upload to EU TRACES NT, share your compliance certificate with your EU buyer. Done.' },
            ].map((step, i) => (
              <div key={step.num} style={{ textAlign: 'center', position: 'relative', zIndex: 1, padding: '0 8px' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 26, boxShadow: '0 4px 20px rgba(26,86,219,0.4)', border: '4px solid #f8faff' }}>
                  {step.icon}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: step.color, letterSpacing: '0.1em', marginBottom: 6 }}>{step.num}</div>
                <h3 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>{step.title}</h3>
                <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.65 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ PRICING ═════════════════════════════════════════════════════════ */}
      <section id="pricing" style={{ background: '#fff', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>Pricing</span>
            <h2 style={{ fontSize: 'clamp(24px,3.5vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 14px', letterSpacing: '-0.02em' }}>
              Start free. Scale as you grow.
            </h2>
            <p style={{ fontSize: 16, color: '#64748b', margin: 0 }}>No credit card required to start. Cancel anytime. Upgrade only when you need more.</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, maxWidth: 900, margin: '0 auto', alignItems: 'start' }} className="nx-pricing-grid">
            {[
              {
                name: 'Free', badge: null, price: '₹0', period: 'forever',
                desc: 'Try NatureXpress with a small export batch',
                cta: 'Start Free — No card', ctaHref: '/signup',
                ctaBg: '#f1f5f9', ctaColor: '#1a56db', ctaBorder: '1px solid #dbeafe',
                cardBg: '#fff', cardBorder: '#e2e8f0', dark: false,
                features: ['3 shipments', '50 farmers total', '10 satellite checks', '3 DDS statements', 'Farm map view', 'Basic dashboard', 'CSV export'],
                locked: ['Bulk CSV import', 'AI Compliance Advisor', 'Compliance certificate', 'Supplier portal'],
              },
              {
                name: 'Pro', badge: 'Most Popular', price: '₹4,999', period: '/month',
                desc: 'For growing exporters with regular EU shipments',
                cta: 'Start Pro Free Trial', ctaHref: '/signup?plan=pro',
                ctaBg: 'linear-gradient(135deg,#1a56db,#3b82f6)', ctaColor: '#fff', ctaBorder: 'none',
                cardBg: 'linear-gradient(150deg,#060e1e,#0b1d40)', cardBorder: 'rgba(59,130,246,0.4)', dark: true,
                features: ['200 shipments', '5,000 farmers total', '2,000 satellite checks', '200 DDS statements', 'Bulk CSV import', 'AI Compliance Advisor (Claude)', 'Compliance certificate PDF', 'Supplier portal', 'Priority support'],
                locked: [],
              },
              {
                name: 'Enterprise', badge: null, price: 'Custom', period: '',
                desc: 'For large exporters and compliance teams',
                cta: 'Contact Sales', ctaHref: 'mailto:sales@naturexpress.in',
                ctaBg: '#fff7ed', ctaColor: '#d97706', ctaBorder: '1px solid #fde68a',
                cardBg: '#fffbeb', cardBorder: '#fde68a', dark: false,
                features: ['Unlimited shipments', 'Unlimited farmers', 'Unlimited satellite checks', 'Custom integrations', 'Dedicated account manager', 'SLA guarantee', 'Audit-ready reports', 'White-label option'],
                locked: [],
              },
            ].map(plan => (
              <div key={plan.name} style={{ background: plan.cardBg, border: `2px solid ${plan.cardBorder}`, borderRadius: 20, padding: 'clamp(20px,2.5vw,28px)', position: 'relative', boxShadow: plan.badge ? '0 16px 56px rgba(26,86,219,0.22)' : '0 2px 12px rgba(0,0,0,0.05)', transform: plan.badge ? 'scale(1.03)' : 'none' }}>
                {plan.badge && (
                  <div style={{ position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(90deg,#1a56db,#3b82f6)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '5px 16px', borderRadius: '0 0 12px 12px', letterSpacing: '0.07em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {plan.badge}
                  </div>
                )}
                <p style={{ margin: '0 0 4px', fontSize: 12, fontWeight: 700, color: plan.dark ? '#60a5fa' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{plan.name}</p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 6 }}>
                  <span style={{ fontSize: 30, fontWeight: 800, color: plan.dark ? '#fff' : '#0f172a', letterSpacing: '-0.02em' }}>{plan.price}</span>
                  {plan.period && <span style={{ fontSize: 13, color: plan.dark ? '#93c5fd' : '#94a3b8' }}>{plan.period}</span>}
                </div>
                <p style={{ fontSize: 12, color: plan.dark ? '#93c5fd' : '#64748b', margin: '0 0 20px', lineHeight: 1.5 }}>{plan.desc}</p>

                <a href={plan.ctaHref}
                  style={{ display: 'block', textAlign: 'center', padding: '11px', background: plan.ctaBg, color: plan.ctaColor, borderRadius: 12, fontSize: 13, fontWeight: 700, textDecoration: 'none', border: plan.ctaBorder, marginBottom: 20, boxShadow: plan.badge ? '0 2px 12px rgba(26,86,219,0.4)' : 'none', transition: 'all 0.15s' }}>
                  {plan.cta}
                </a>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={plan.dark ? '#4ade80' : '#22c55e'} strokeWidth="2.5" style={{ flexShrink: 0, marginTop: 1 }}><polyline points="20 6 9 17 4 12"/></svg>
                      <span style={{ fontSize: 12, color: plan.dark ? '#bfdbfe' : '#374151', lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                  {plan.locked.map(f => (
                    <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      <span style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════ FAQ ═════════════════════════════════════════════════════════════ */}
      <section id="faq" style={{ background: '#f8faff', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span style={{ display: 'inline-block', fontSize: 11, fontWeight: 700, color: '#1a56db', textTransform: 'uppercase', letterSpacing: '0.1em', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '5px 14px', marginBottom: 14 }}>FAQ</span>
            <h2 style={{ fontSize: 'clamp(22px,3vw,36px)', fontWeight: 800, color: '#0f172a', margin: '0 0 12px', letterSpacing: '-0.02em' }}>
              Questions Indian exporters ask us
            </h2>
            <p style={{ fontSize: 15, color: '#64748b', margin: 0 }}>Everything you need to know before getting started.</p>
          </div>
          <div style={{ background: '#fff', borderRadius: 18, padding: '8px 28px', border: '1px solid #e2e8f0', boxShadow: '0 2px 16px rgba(0,0,0,0.04)' }}>
            {[
              { q: 'What is EUDR and why does it affect Indian coffee exporters?', a: 'The EU Deforestation Regulation (EU 2023/1115) requires operators selling coffee, cocoa, soy, palm oil, timber, rubber, and cattle into the EU to prove their products are deforestation-free after December 31, 2020. Indian coffee exporters must provide a verified Due Diligence Statement (DDS) with GPS coordinates for every farm plot — without it, EU customs will reject the shipment.' },
              { q: 'What is a DDS and how do I file it in TRACES NT?', a: 'A Due Diligence Statement is a document you submit to the EU TRACES NT portal before shipping. It includes GPS coordinates for all farm plots, satellite verification of no deforestation since Dec 2020, and your supply chain data. NatureXpress generates the XML file in the exact TRACES NT format — you just upload it to the portal.' },
              { q: 'How many farmers can I manage on the free plan?', a: 'The free plan includes 3 shipments, up to 50 farmers in total, and 10 satellite checks. This is sufficient to test the full workflow with a small batch before committing to a paid plan. No credit card required — ever.' },
              { q: 'How accurate is the satellite deforestation check?', a: 'We use Sentinel-2 satellite imagery cross-referenced against global forest baselines. Each GPS polygon is checked for forest cover change since December 31, 2020 — the legal EUDR cutoff. Results include confidence scores and are audit-ready for EU regulators.' },
              { q: 'Can I upload GPS data for 200+ farmers at once?', a: 'Yes. The Pro plan supports up to 5,000 farmers via CSV upload. Our engine validates GPS coordinates, runs satellite checks automatically, and flags non-compliant farms before you generate the DDS. A typical 200-farmer import takes under 10 minutes end to end.' },
              { q: 'My farmers don\'t have GPS coordinates. Can I still use NatureXpress?', a: 'Yes. You can use our supplier portal to send farmers a magic link — they submit their own GPS coordinates from their phone. We also support manual coordinate entry with village-level geocoding as a starting point.' },
            ].map(faq => (
              <FAQ key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>
      </section>

      {/* ══════ FINAL CTA ═══════════════════════════════════════════════════════ */}
      <section style={{ background: 'linear-gradient(150deg,#060e1e 0%,#0b1d40 40%,#0f2d6b 75%,#1a3f8f 100%)', padding: 'clamp(64px,9vw,100px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '70%', maxWidth: 700, height: '200%', background: 'radial-gradient(ellipse, rgba(59,130,246,0.12) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', maxWidth: 640, margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 100, padding: '7px 16px', marginBottom: 28 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block', animation: 'nx-pulse 1.8s ease infinite' }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.05em' }}>EUDR enforcement is active now — don&apos;t wait</span>
          </div>
          <h2 style={{ fontSize: 'clamp(26px,4vw,46px)', fontWeight: 800, color: '#fff', margin: '0 0 18px', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Don&apos;t lose your EU market access.<br />
            <span style={{ background: 'linear-gradient(90deg,#60a5fa,#38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Your first shipment is free.
            </span>
          </h2>
          <p style={{ fontSize: 16, color: '#93c5fd', margin: '0 0 36px', lineHeight: 1.7 }}>
            Join Indian coffee exporters who have made EUDR compliance fast, simple, and fully audit-ready. Start with 3 free shipments — no credit card, no commitment.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
            <a href="/signup"
              style={{ padding: '14px 32px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 14, fontSize: 16, fontWeight: 700, textDecoration: 'none', boxShadow: '0 6px 28px rgba(26,86,219,0.55)', transition: 'all 0.2s', display: 'inline-flex', alignItems: 'center', gap: 8 }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 10px 36px rgba(26,86,219,0.65)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 6px 28px rgba(26,86,219,0.55)'; }}>
              Start Free Compliance Check
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </a>
            <a href="mailto:sales@naturexpress.in"
              style={{ padding: '14px 24px', background: 'rgba(255,255,255,0.07)', color: '#fff', borderRadius: 14, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)' }}>
              Talk to Our Team
            </a>
          </div>
          <p style={{ fontSize: 12, color: '#60a5fa', margin: 0 }}>Free · No credit card · 3 shipments · Setup in 5 minutes</p>
        </div>
      </section>

      {/* ══════ FOOTER ══════════════════════════════════════════════════════════ */}
      <footer style={{ background: '#070e1a', padding: 'clamp(40px,6vw,60px) clamp(16px,4vw,48px) 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40, paddingBottom: 40, borderBottom: '1px solid #1e293b' }} className="nx-footer-grid">
            <div>
              <img
                src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png"
                alt="NatureXpress EUDR"
                style={{ height: 30, marginBottom: 16, filter: 'brightness(0) invert(1)', opacity: 0.85 }}
                onError={e => { (e.currentTarget as HTMLElement).style.display = 'none'; }}
              />
              <p style={{ fontSize: 13, lineHeight: 1.7, color: '#475569', margin: '0 0 16px', maxWidth: 260 }}>
                Enabling frictionless global trade through EUDR compliance intelligence. Built for Indian exporters.
              </p>
              <p style={{ fontSize: 11, color: '#334155', margin: '0 0 2px' }}>Pratwi Solutions Private Limited (NatureXpress)</p>
              <p style={{ fontSize: 11, color: '#334155', margin: '0 0 14px' }}>Subhash Nagar, LB — Indore, MP — India</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['🔒 AES-256', '🛡️ GDPR Compliant', '🇪🇺 EU Reg. 2023/1115'].map(t => (
                  <span key={t} style={{ fontSize: 10, color: '#475569', background: '#0f172a', padding: '4px 9px', borderRadius: 6, border: '1px solid #1e293b' }}>{t}</span>
                ))}
              </div>
            </div>
            {[
              { title: 'Platform', links: ['Features', 'How It Works', 'EUDR Compliance', 'Request Demo', 'Pricing'] },
              { title: 'Company', links: ['Privacy Policy', 'Terms & Conditions', 'Support', 'Legal', 'Blog'] },
              { title: 'Resources', links: ['EUDR Guide', 'DDS Tutorial', 'TRACES NT Help', 'Satellite FAQ', 'API Docs'] },
            ].map(col => (
              <div key={col.title}>
                <p style={{ fontSize: 10, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 16px' }}>{col.title}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                  {col.links.map(l => (
                    <a key={l} href="#" style={{ fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}>
                      {l}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <p style={{ fontSize: 12, color: '#334155', margin: 0 }}>© 2026 Pratwi Solutions Private Limited. All Rights Reserved.</p>
            <div style={{ display: 'flex', gap: 16 }}>
              {['Data encrypted end-to-end', 'Hosted on secure infrastructure'].map(t => (
                <span key={t} style={{ fontSize: 11, color: '#334155' }}>✓ {t}</span>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* ══════ GLOBAL STYLES ═══════════════════════════════════════════════════ */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;1,9..40,400&display=swap');

        .nx-landing-root * { box-sizing: border-box; }

        @keyframes nx-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.5); }
          50%       { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
        }

        /* ── Responsive breakpoints ───────────────────────── */
        @media (max-width: 1023px) {
          .nx-desklinks { display: none !important; }
          .nx-hamburger { display: flex !important; }
          .nx-hero-grid { grid-template-columns: 1fr !important; }
          .nx-hero-card { display: none !important; }
          .nx-step-connector { display: none !important; }
          .nx-steps-grid { grid-template-columns: 1fr 1fr !important; gap: 24px !important; }
          .nx-footer-grid { grid-template-columns: 1fr 1fr !important; }
          .nx-pricing-grid { grid-template-columns: 1fr !important; max-width: 420px !important; }
        }

        @media (max-width: 767px) {
          .nx-two-col { grid-template-columns: 1fr !important; }
          .nx-feature-grid { grid-template-columns: 1fr !important; }
          .nx-stats-grid { grid-template-columns: 1fr 1fr !important; }
          .nx-steps-grid { grid-template-columns: 1fr !important; }
          .nx-footer-grid { grid-template-columns: 1fr !important; }
        }

        /* ── Smooth scroll ────────────────────────────────── */
        html { scroll-behavior: smooth; }

        /* ── Input placeholder colour on dark bg ─────────── */
        input::placeholder { color: rgba(255,255,255,0.35) !important; }
      `}</style>

    </div>
  );
}
