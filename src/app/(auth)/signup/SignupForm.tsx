'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { EnvelopeSimple, Check } from '@phosphor-icons/react';
import BrandLogo from '@/components/BrandLogo';
import { playErrorThud, playScanComplete } from '@/lib/microFeedback';
import { getStoredAttribution } from '@/lib/utmAttribution';

const inp: React.CSSProperties = {
  width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0',
  borderRadius: 10, fontSize: 14, color: '#0f172a', background: '#f8fafc',
  outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
  transition: 'border-color 0.15s, background 0.15s',
};

export default function SignupForm() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [name,       setName]       = useState('');
  const [company,    setCompany]    = useState('');
  const [phone,      setPhone]      = useState('');
  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [error,      setError]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done,       setDone]       = useState(false);

  useEffect(() => {
    if (!loading && user) {
      const selectedPlan = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('plan') : null;
      router.replace(selectedPlan === 'growth' || selectedPlan === 'pro' ? '/plans' : '/dashboard');
    }
  }, [user, loading, router]);

  // Hide form while redirecting an already-authenticated user
  if (!loading && user) return null;

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password || !name.trim()) return;
    if (password.length < 8) { playErrorThud(); setError('Password must be at least 8 characters.'); return; }
    setSubmitting(true);
    setError('');

    const selectedPlan = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('plan') : null;
    const redirectPath = selectedPlan === 'growth' || selectedPlan === 'pro' ? '/plans' : '/dashboard';

    const attribution = getStoredAttribution();
    const { error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          company_name: company.trim(),
          phone: phone.trim(),
          ...(attribution?.utm_source ? { attribution_source: attribution.utm_source } : {}),
          ...(attribution?.utm_medium ? { attribution_medium: attribution.utm_medium } : {}),
          ...(attribution?.utm_campaign ? { attribution_campaign: attribution.utm_campaign } : {}),
          ...(attribution?.hs ? { attribution_hs: attribution.hs } : {}),
        },
        emailRedirectTo: `${window.location.origin}${redirectPath}`,
      },
    });

    if (err) { playErrorThud(); setError(err.message); setSubmitting(false); }
    else { playScanComplete(); setDone(true); }
  }

  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#0f4c3a'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e5e4de'; e.target.style.background = '#fafaf8'; };

  if (done) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f4', padding: 16, fontFamily: "'Inter',system-ui,sans-serif" }}>
        <div style={{ width: '100%', maxWidth: 440, background: '#fff', border: '1px solid #e5e4de', borderRadius: 20, padding: '40px 36px', boxShadow: '0 4px 32px rgba(13,20,17,0.08)', textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#eaf2ee', border: '2px solid #cce0d6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#0f4c3a' }}>
            <EnvelopeSimple size={28} weight="duotone" />
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0d1411', margin: '0 0 8px' }}>Confirm your email</h2>
          <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 8px' }}>
            We sent a confirmation link to
          </p>
          <p style={{ fontSize: 14, fontWeight: 700, color: '#0d1411', margin: '0 0 24px' }}>{email}</p>
          <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>
            Click the link in the email to activate your account and get started. Check your spam folder if you don&apos;t see it.
          </p>
          <a href="/login" style={{ display: 'inline-block', marginTop: 28, fontSize: 13, color: '#0f4c3a', fontWeight: 600, textDecoration: 'none' }}>
            ← Back to sign in
          </a>
        </div>
        <style>{`*{box-sizing:border-box}`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f4', padding: 16, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        <div style={{ background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 12, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Check size={16} weight="bold" color="#0f4c3a" style={{ flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#0f4c3a', fontWeight: 600 }}>
            Complimentary 5-Plot Satellite Check included — no credit card required
          </span>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 20, padding: 'clamp(28px,5vw,40px) clamp(20px,5vw,36px)', boxShadow: '0 4px 32px rgba(13,20,17,0.08)' }}>

          <Link href="/" style={{ display: 'inline-block', marginBottom: 28, textDecoration: 'none' }}>
            <BrandLogo />
          </Link>

          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.02em' }}>
            Create your free account
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 28px' }}>
            Start generating EUDR-compliant DDS statements in minutes
          </p>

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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                  Company <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
                </label>
                <input
                  type="text" autoComplete="organization" value={company}
                  onChange={e => setCompany(e.target.value)}
                  onFocus={focusIn} onBlur={focusOut}
                  style={inp} placeholder="ABC Exports Pvt Ltd"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 7 }}>
                  WhatsApp / Phone <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
                </label>
                <input
                  type="tel" autoComplete="tel" value={phone}
                  onChange={e => setPhone(e.target.value)}
                  onFocus={focusIn} onBlur={focusOut}
                  style={inp} placeholder="+91 98..."
                />
              </div>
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
                background: submitting ? '#94a3b8' : '#0f4c3a',
                color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                boxShadow: submitting ? 'none' : '0 4px 14px rgba(15,76,58,0.28)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}>
              {submitting ? <><Spinner /> Creating account…</> : 'Create free account'}
            </button>
          </form>

          <p style={{ fontSize: 13, color: '#64748b', textAlign: 'center', margin: '24px 0 0' }}>
            Already have an account?{' '}
            <a href="/login" style={{ color: '#0f4c3a', fontWeight: 600, textDecoration: 'none' }}>
              Sign in
            </a>
          </p>

        </div>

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
