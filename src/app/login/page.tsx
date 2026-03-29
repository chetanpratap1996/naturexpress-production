'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── Inline styles ────────────────────────────────────────────────────────────
const inp: React.CSSProperties = {
  width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0',
  borderRadius: 10, fontSize: 14, color: '#0f172a', background: '#f8fafc',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  transition: 'border-color 0.15s, background 0.15s',
};

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [magicSent,  setMagicSent]  = useState(false);
  const [magicEmail, setMagicEmail] = useState('');
  const [tab,        setTab]        = useState<'password' | 'magic'>('password');

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) { setError(err.message); setSubmitting(false); }
    else router.replace('/dashboard');
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!magicEmail.trim()) return;
    setSubmitting(true);
    setError('');
    const { error: err } = await supabase.auth.signInWithOtp({
      email: magicEmail.trim(),
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    if (err) { setError(err.message); setSubmitting(false); }
    else { setMagicSent(true); setSubmitting(false); }
  }

  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };

  // ── SSR/loading skeleton — shown before JS hydrates or while auth loads ──────
  const skeleton = (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 20, padding: '40px 36px', boxShadow: '0 4px 32px rgba(15,23,42,0.08)' }}>
        {/* Logo placeholder */}
        <div style={{ width: 120, height: 28, borderRadius: 8, background: '#e4eaf4', marginBottom: 24, animation: 'nx-shimmer 1.4s ease infinite' }} />
        <div style={{ width: '60%', height: 20, borderRadius: 6, background: '#e4eaf4', marginBottom: 8, animation: 'nx-shimmer 1.4s ease infinite' }} />
        <div style={{ width: '80%', height: 14, borderRadius: 6, background: '#f1f5f9', marginBottom: 28, animation: 'nx-shimmer 1.4s ease infinite' }} />
        {[1, 2].map(i => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{ width: '30%', height: 11, borderRadius: 4, background: '#f1f5f9', marginBottom: 7, animation: 'nx-shimmer 1.4s ease infinite' }} />
            <div style={{ width: '100%', height: 44, borderRadius: 10, background: '#f1f5f9', animation: 'nx-shimmer 1.4s ease infinite' }} />
          </div>
        ))}
        <div style={{ width: '100%', height: 44, borderRadius: 10, background: '#c7d7fd', marginTop: 8, animation: 'nx-shimmer 1.4s ease infinite' }} />
      </div>
      <style>{`@keyframes nx-shimmer{0%{opacity:1}50%{opacity:.45}100%{opacity:1}}`}</style>
    </div>
  );

  if (loading) return skeleton;
  if (user)    return null; // redirect in effect

  // ── Main form ─────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff', padding: 16, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* Card */}
        <div style={{ background: '#fff', borderRadius: 20, padding: 'clamp(28px,5vw,40px) clamp(20px,5vw,36px)', boxShadow: '0 4px 32px rgba(15,23,42,0.08)' }}>

          {/* Logo */}
          <a href="/" style={{ display: 'inline-block', marginBottom: 28, textDecoration: 'none' }}>
            <img
              src="/images/naturexpress-eudr-logo.png"
              alt="NatureXpress EUDR"
              height={48}
              style={{ height: 48, width: 'auto', objectFit: 'contain', display: 'block' }}
              onError={e => {
                const img = e.currentTarget as HTMLImageElement;
                img.style.display = 'none';
                const fallback = img.nextSibling as HTMLElement | null;
                if (fallback) fallback.style.display = 'block';
              }}
            />
            <span style={{ display: 'none', fontSize: 18, fontWeight: 800, color: '#1a56db', letterSpacing: '-0.02em' }}>
              NatureXpress EUDR
            </span>
          </a>

          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
            Sign in to your account
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 28px' }}>
            EUDR compliance platform for Indian exporters
          </p>

          {/* Tab switcher */}
          <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 10, padding: 4, marginBottom: 24, gap: 4 }}>
            {(['password', 'magic'] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setError(''); }}
                style={{
                  flex: 1, padding: '8px 0', fontSize: 13, fontWeight: 600, border: 'none',
                  borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                  background: tab === t ? '#fff' : 'transparent',
                  color:      tab === t ? '#0f172a' : '#64748b',
                  boxShadow:  tab === t ? '0 1px 4px rgba(15,23,42,0.08)' : 'none',
                }}>
                {t === 'password' ? 'Password' : 'Magic link'}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c', marginBottom: 16 }}>
              {error}
            </div>
          )}

          {/* Password login */}
          {tab === 'password' && (
            <form onSubmit={handlePasswordLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                  Email address
                </label>
                <input
                  type="email" required autoComplete="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  onFocus={focusIn} onBlur={focusOut}
                  style={inp} placeholder="you@company.com"
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Password</label>
                  <a href="/forgot-password" style={{ fontSize: 12, color: '#1a56db', textDecoration: 'none' }}>
                    Forgot password?
                  </a>
                </div>
                <input
                  type="password" required autoComplete="current-password" value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={focusIn} onBlur={focusOut}
                  style={inp} placeholder="••••••••"
                />
              </div>
              <button type="submit" disabled={submitting}
                style={{
                  width: '100%', padding: '12px 0', background: submitting ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                  color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  boxShadow: submitting ? 'none' : '0 2px 12px rgba(26,86,219,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}>
                {submitting
                  ? <><Spinner /> Signing in…</>
                  : 'Sign in'}
              </button>
            </form>
          )}

          {/* Magic link */}
          {tab === 'magic' && !magicSent && (
            <form onSubmit={handleMagicLink} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                  Email address
                </label>
                <input
                  type="email" required autoComplete="email" value={magicEmail}
                  onChange={e => setMagicEmail(e.target.value)}
                  onFocus={focusIn} onBlur={focusOut}
                  style={inp} placeholder="you@company.com"
                />
              </div>
              <button type="submit" disabled={submitting}
                style={{
                  width: '100%', padding: '12px 0', background: submitting ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                  color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700,
                  cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  boxShadow: submitting ? 'none' : '0 2px 12px rgba(26,86,219,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}>
                {submitting
                  ? <><Spinner /> Sending…</>
                  : 'Send magic link'}
              </button>
              <p style={{ fontSize: 12, color: '#64748b', textAlign: 'center', margin: 0 }}>
                We'll email you a one-click sign-in link — no password needed.
              </p>
            </form>
          )}

          {/* Magic link sent */}
          {tab === 'magic' && magicSent && (
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#ecfdf5', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
              <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>Check your email</p>
              <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
                We sent a sign-in link to <strong style={{ color: '#0f172a' }}>{magicEmail}</strong>
              </p>
              <button onClick={() => { setMagicSent(false); setMagicEmail(''); }}
                style={{ fontSize: 13, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit' }}>
                Use a different email
              </button>
            </div>
          )}

          {/* Sign up link */}
          <p style={{ fontSize: 13, color: '#64748b', textAlign: 'center', margin: '24px 0 0' }}>
            Don't have an account?{' '}
            <a href="/signup" style={{ color: '#1a56db', fontWeight: 600, textDecoration: 'none' }}>
              Sign up free
            </a>
          </p>

        </div>

        {/* Footer note */}
        <p style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 16 }}>
          By signing in you agree to our{' '}
          <a href="/terms"   style={{ color: '#64748b', textDecoration: 'underline' }}>Terms</a> &amp;{' '}
          <a href="/privacy" style={{ color: '#64748b', textDecoration: 'underline' }}>Privacy Policy</a>
        </p>

      </div>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}

function Spinner() {
  return (
    <div style={{ width: 15, height: 15, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', flexShrink: 0 }} />
  );
}
