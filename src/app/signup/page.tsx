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

export default function SignupPage() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done,       setDone]       = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password || !name.trim()) return;
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setSubmitting(true);
    setError('');

    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (err) { setError(err.message); setSubmitting(false); }
    else setDone(true);
  }

  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };

  // ── SSR/loading skeleton ──────────────────────────────────────────────────
  const skeleton = (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 20, padding: '40px 36px', boxShadow: '0 4px 32px rgba(15,23,42,0.08)' }}>
        <div style={{ width: 120, height: 28, borderRadius: 8, background: '#e4eaf4', marginBottom: 24, animation: 'nx-shimmer 1.4s ease infinite' }} />
        <div style={{ width: '70%', height: 20, borderRadius: 6, background: '#e4eaf4', marginBottom: 8, animation: 'nx-shimmer 1.4s ease infinite' }} />
        <div style={{ width: '85%', height: 14, borderRadius: 6, background: '#f1f5f9', marginBottom: 28, animation: 'nx-shimmer 1.4s ease infinite' }} />
        {[1, 2, 3].map(i => (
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
  if (user)    return null;

  // ── Email confirmed screen ─────────────────────────────────────────────────
  if (done) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff', padding: 16, fontFamily: "'Inter',system-ui,sans-serif" }}>
        <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 20, padding: '40px 36px', boxShadow: '0 4px 32px rgba(15,23,42,0.08)', textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#ecfdf5', border: '2px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <svg width="26" height="26" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>Confirm your email</h2>
          <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 8px' }}>
            We sent a confirmation link to
          </p>
          <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 24px' }}>{email}</p>
          <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>
            Click the link in the email to activate your account and get started. Check your spam folder if you don't see it.
          </p>
          <a href="/login" style={{ display: 'inline-block', marginTop: 28, fontSize: 13, color: '#1a56db', fontWeight: 600, textDecoration: 'none' }}>
            ← Back to sign in
          </a>
        </div>
        <style>{`*{box-sizing:border-box}`}</style>
      </div>
    );
  }

  // ── Main form ─────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4ff', padding: 16, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        {/* Free plan callout */}
        <div style={{ background: 'linear-gradient(135deg,#eff6ff,#f0fdf4)', border: '1px solid #bfdbfe', borderRadius: 12, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          <span style={{ fontSize: 13, color: '#1e40af', fontWeight: 500 }}>
            Free plan — 3 shipments, 50 farmers, no credit card required
          </span>
        </div>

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
            Create your free account
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 28px' }}>
            Start generating EUDR-compliant DDS statements in minutes
          </p>

          {/* Error */}
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c', marginBottom: 16 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                Full name
              </label>
              <input
                type="text" required autoComplete="name" value={name}
                onChange={e => setName(e.target.value)}
                onFocus={focusIn} onBlur={focusOut}
                style={inp} placeholder="Rajesh Kumar"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                Work email
              </label>
              <input
                type="email" required autoComplete="email" value={email}
                onChange={e => setEmail(e.target.value)}
                onFocus={focusIn} onBlur={focusOut}
                style={inp} placeholder="you@company.com"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                Password <span style={{ fontWeight: 400, color: '#94a3b8' }}>(min 8 characters)</span>
              </label>
              <input
                type="password" required autoComplete="new-password" value={password}
                onChange={e => setPassword(e.target.value)}
                onFocus={focusIn} onBlur={focusOut}
                style={inp} placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={submitting}
              style={{
                width: '100%', padding: '12px 0', marginTop: 4,
                background: submitting ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)',
                color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                boxShadow: submitting ? 'none' : '0 2px 12px rgba(26,86,219,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
              {submitting
                ? <><Spinner /> Creating account…</>
                : 'Create free account'}
            </button>
          </form>

          {/* Sign in link */}
          <p style={{ fontSize: 13, color: '#64748b', textAlign: 'center', margin: '24px 0 0' }}>
            Already have an account?{' '}
            <a href="/login" style={{ color: '#1a56db', fontWeight: 600, textDecoration: 'none' }}>
              Sign in
            </a>
          </p>

        </div>

        {/* Footer note */}
        <p style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', marginTop: 16 }}>
          By signing up you agree to our{' '}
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
