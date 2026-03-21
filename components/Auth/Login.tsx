'use client';

/**
 * components/Auth/Login.tsx
 *
 * NOTE: The old version of this file used localStorage for auth which bypassed
 * Supabase entirely. This has been replaced with a proper Supabase auth component.
 *
 * This component is a standalone auth form that can be embedded anywhere.
 * For the full-page login experience, use src/app/login/page.tsx directly.
 */

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

interface Props {
  onSuccess?: () => void;
  redirectTo?: string;
  defaultEmail?: string;
}

export default function LoginForm({ onSuccess, redirectTo = '/dashboard', defaultEmail = '' }: Props) {
  const [email, setEmail]       = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) { setError('Please enter your email and password'); return; }
    setLoading(true); setError(null);
    try {
      const { error: err } = await getSupabase().auth.signInWithPassword({
        email: email.trim(), password,
      });
      if (err) throw err;
      if (onSuccess) {
        onSuccess();
      } else {
        window.location.replace(redirectTo);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login failed';
      setError(msg.includes('Invalid login') ? 'Incorrect email or password' : msg);
    } finally { setLoading(false); }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none',
    transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box',
  };

  return (
    <div style={{ fontFamily: "'Inter',system-ui,sans-serif" }}>
      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '11px 14px', marginBottom: 16 }}>
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span style={{ fontSize: 13, color: '#b91c1c' }}>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 7 }}>Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="you@company.com" autoComplete="email"
            style={inp}
            onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Password</label>
            <a href="/login" style={{ fontSize: 12, color: '#1a56db', textDecoration: 'none', fontWeight: 600 }}>Forgot?</a>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" autoComplete="current-password"
              style={{ ...inp, paddingRight: 44 }}
              onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; }}
            />
            <button type="button" onClick={() => setShowPw(p => !p)}
              style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
              {showPw
                ? <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                : <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              }
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading}
          style={{ padding: '13px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 16px rgba(26,86,219,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s' }}>
          {loading
            ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Signing in…</>
            : 'Sign in to Dashboard →'}
        </button>
      </form>

      <p style={{ textAlign: 'center', fontSize: 13, color: '#64748b', margin: '16px 0 0' }}>
        No account?{' '}
        <a href="/signup" style={{ color: '#1a56db', fontWeight: 700, textDecoration: 'none' }}>Sign up free</a>
      </p>

      <style>{`@keyframes nx-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
