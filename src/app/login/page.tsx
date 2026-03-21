'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ─── Layout escape: login/signup are public pages, undo layout padding ────────
const pageStyle: React.CSSProperties = {
  marginLeft: 'var(--nx-ml, 0px)',
  marginTop: 'var(--nx-mt, 0px)',
  width: 'var(--nx-w, 100%)',
  minHeight: '100vh',
};

export default function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [mode, setMode]         = useState<'login' | 'reset'>('login');
  const [resetSent, setResetSent] = useState(false);

  // Redirect already-logged-in users
  useEffect(() => {
    getSupabase().auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.replace('/dashboard');
    });
  }, []);

  // Inject layout escape CSS
  useEffect(() => {
    const id = 'nx-escape';
    if (!document.getElementById(id)) {
      const s = document.createElement('style');
      s.id = id;
      s.textContent = `
        @media (max-width:1023px){:root{--nx-mt:-56px;--nx-ml:0px;--nx-w:100vw}}
        @media (min-width:1024px){:root{--nx-mt:0px;--nx-ml:-220px;--nx-w:calc(100% + 220px)}}
      `;
      document.head.appendChild(s);
    }
    return () => { document.getElementById(id)?.remove(); };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Please enter your email and password'); return; }
    setLoading(true); setError(null);
    try {
      const { error: err } = await getSupabase().auth.signInWithPassword({
        email: email.trim(), password,
      });
      if (err) throw err;
      window.location.replace('/dashboard');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login failed';
      setError(msg.includes('Invalid login') || msg.includes('invalid') ? 'Incorrect email or password. Please try again.' : msg);
    } finally { setLoading(false); }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) { setError('Enter your email address first'); return; }
    setLoading(true); setError(null);
    try {
      const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset`,
      });
      if (err) throw err;
      setResetSent(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Password reset failed. Please try again.');
    } finally { setLoading(false); }
  }

  // ── Shared styles ────────────────────────────────────────────────────────────
  const inp: React.CSSProperties = { width: '100%', padding: '12px 16px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none', transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box' };

  return (
    <div style={{ ...pageStyle, display: 'flex', background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eeff 50%, #f0f6ff 100%)', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Left: brand panel (desktop only) ─────────────────────────────────── */}
      <div className="nx-brand-panel" style={{ flex: '0 0 420px', background: 'linear-gradient(155deg,#0d1f4e 0%,#162d75 40%,#1e3fa3 80%,#2563eb 100%)', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
        {/* Background texture */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1.5px, transparent 1.5px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '-10%', right: '-15%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(96,165,250,0.2) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-10%', left: '-10%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(52,211,153,0.1) 0%, transparent 65%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative' }}>
          {/* Logo */}
          <a href="/" style={{ display: 'inline-block', marginBottom: 48, textDecoration: 'none' }}>
            <img
              src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png"
              alt="NatureXpress EUDR"
              style={{ height: 40, filter: 'brightness(0) invert(1)', opacity: 0.95 }}
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const span = document.createElement('span');
                span.textContent = 'NatureXpress EUDR';
                span.style.cssText = 'font-size:18px;font-weight:800;color:#fff;letter-spacing:-0.02em';
                (e.currentTarget as HTMLImageElement).parentNode?.appendChild(span);
              }}
            />
          </a>

          <h2 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 28, fontWeight: 800, color: '#fff', lineHeight: 1.2, letterSpacing: '-0.03em', margin: '0 0 16px' }}>
            EUDR compliance<br />made simple
          </h2>
          <p style={{ fontSize: 15, color: '#bfdbfe', lineHeight: 1.7, margin: '0 0 40px' }}>
            Satellite-verified due diligence for Indian coffee exporters. Generate TRACES NT-ready DDS in 48 hours.
          </p>

          {/* Social proof */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { icon: '🛰️', text: 'Sentinel-2 satellite verification' },
              { icon: '📋', text: 'Auto-generate TRACES NT XML' },
              { icon: '⚡', text: 'From CSV to DDS in 48 hours' },
              { icon: '✅', text: '98.6% compliance rate' },
            ].map(item => (
              <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>{item.icon}</div>
                <span style={{ fontSize: 13, color: '#bfdbfe', fontWeight: 500 }}>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom trust badge */}
        <div style={{ position: 'relative', paddingTop: 32, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <p style={{ fontSize: 11, color: '#60a5fa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 10px' }}>Trusted by Indian exporters</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Karnataka', 'Kerala', 'Coorg', 'Chikmagalur'].map(r => (
              <span key={r} style={{ fontSize: 11, color: '#93c5fd', background: 'rgba(255,255,255,0.08)', padding: '4px 10px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.12)' }}>{r}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: form panel ─────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(24px,4vw,48px)' }}>
        <div style={{ width: '100%', maxWidth: 420 }}>

          {/* Mobile logo */}
          <div className="nx-mobile-logo" style={{ textAlign: 'center', marginBottom: 32, display: 'none' }}>
            <a href="/">
              <img
                src="https://raw.githubusercontent.com/chetanpratap1996/naturexpress-production/refs/heads/main/public/images/NatureXpress%20_EUDR_logo.png"
                alt="NatureXpress EUDR"
                style={{ height: 36, objectFit: 'contain' }}
              />
            </a>
          </div>

          {resetSent ? (
            /* ── Reset sent confirmation ──────────────────────────────────────── */
            <div style={{ textAlign: 'center', background: '#fff', borderRadius: 20, padding: 40, boxShadow: '0 4px 40px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 28 }}>📧</div>
              <h2 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 10px', letterSpacing: '-0.02em' }}>Check your email</h2>
              <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.7, margin: '0 0 24px' }}>
                We sent a password reset link to<br /><strong style={{ color: '#0f172a' }}>{email}</strong>
              </p>
              <button onClick={() => { setResetSent(false); setMode('login'); setError(null); }}
                style={{ padding: '10px 24px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Back to login
              </button>
            </div>
          ) : (
            <div style={{ background: '#fff', borderRadius: 22, boxShadow: '0 4px 48px rgba(0,0,0,0.09), 0 0 0 1px rgba(0,0,0,0.04)', overflow: 'hidden' }}>

              {/* Form header */}
              <div style={{ padding: '28px 32px 0' }}>
                <h1 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.03em' }}>
                  {mode === 'login' ? 'Welcome back' : 'Reset password'}
                </h1>
                <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 28px' }}>
                  {mode === 'login'
                    ? <>Don&apos;t have an account? <a href="/signup" style={{ color: '#1a56db', fontWeight: 600, textDecoration: 'none' }}>Sign up free →</a></>
                    : 'Enter your email and we\'ll send a reset link'}
                </p>
              </div>

              <div style={{ padding: '0 32px 32px' }}>
                {error && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 14px', marginBottom: 20 }}>
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <span style={{ fontSize: 13, color: '#b91c1c', lineHeight: 1.5 }}>{error}</span>
                  </div>
                )}

                <form onSubmit={mode === 'login' ? handleLogin : handleReset} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>Work email</label>
                    <input
                      type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="you@company.com" autoComplete="email" autoFocus
                      style={inp}
                      onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#1a56db'; (e.target as HTMLInputElement).style.background = '#fff'; (e.target as HTMLInputElement).style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
                      onBlur={e => { (e.target as HTMLInputElement).style.borderColor = '#e2e8f0'; (e.target as HTMLInputElement).style.background = '#f8fafc'; (e.target as HTMLInputElement).style.boxShadow = 'none'; }}
                    />
                  </div>

                  {mode === 'login' && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Password</label>
                        <button type="button" onClick={() => { setMode('reset'); setError(null); }}
                          style={{ fontSize: 12, color: '#1a56db', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                          Forgot password?
                        </button>
                      </div>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
                          placeholder="••••••••" autoComplete="current-password"
                          style={{ ...inp, paddingRight: 48 }}
                          onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#1a56db'; (e.target as HTMLInputElement).style.background = '#fff'; (e.target as HTMLInputElement).style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
                          onBlur={e => { (e.target as HTMLInputElement).style.borderColor = '#e2e8f0'; (e.target as HTMLInputElement).style.background = '#f8fafc'; (e.target as HTMLInputElement).style.boxShadow = 'none'; }}
                        />
                        <button type="button" onClick={() => setShowPw(p => !p)}
                          style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
                          {showPw
                            ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                            : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          }
                        </button>
                      </div>
                    </div>
                  )}

                  <button type="submit" disabled={loading}
                    style={{ padding: '14px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 20px rgba(26,86,219,0.4)', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 4 }}
                    onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; }}>
                    {loading
                      ? <><div style={{ width: 18, height: 18, border: '2.5px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> {mode === 'login' ? 'Signing in…' : 'Sending…'}</>
                      : mode === 'login' ? 'Sign in to Dashboard →' : 'Send reset link →'}
                  </button>

                  {mode === 'reset' && (
                    <button type="button" onClick={() => { setMode('login'); setError(null); }}
                      style={{ padding: '12px', background: 'none', border: '1px solid #e2e8f0', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
                      ← Back to login
                    </button>
                  )}
                </form>
              </div>

              {/* Footer */}
              <div style={{ padding: '16px 32px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                  New to NatureXpress?{' '}
                  <a href="/signup" style={{ color: '#1a56db', fontWeight: 700, textDecoration: 'none' }}>Create free account</a>
                </p>
                <div style={{ display: 'flex', gap: 12 }}>
                  {['🔒 AES-256', '🛡️ GDPR'].map(t => (
                    <span key={t} style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>{t}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        @media (max-width: 767px) {
          .nx-brand-panel { display: none !important; }
          .nx-mobile-logo { display: block !important; }
        }
      `}</style>
    </div>
  );
}
