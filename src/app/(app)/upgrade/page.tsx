'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function getStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: '#e2e8f0' };
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: 'Weak',   color: '#ef4444' };
  if (score <= 2) return { score, label: 'Fair',   color: '#f97316' };
  if (score <= 3) return { score, label: 'Good',   color: '#f59e0b' };
  return               { score, label: 'Strong', color: '#22c55e' };
}

export default function SignupPage() {
  const [form, setForm]     = useState({ email: '', password: '', company_name: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [done, setDone]     = useState(false);
  const [plan, setPlan]     = useState<'Free' | 'Pro' | 'Enterprise'>('Free');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const e = params.get('email'), p = params.get('plan');
    if (e) setForm(f => ({ ...f, email: e }));
    if (p === 'pro') setPlan('Pro');
    if (p === 'enterprise') setPlan('Enterprise');
  }, []);

  useEffect(() => {
    getSupabase().auth.getSession().then(({ data: { session } }) => {
      if (session) window.location.replace('/dashboard');
    });
  }, []);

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

  const set = useCallback((k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(f => ({ ...f, [k]: e.target.value }));
    setError(null);
  }, []);

  const strength = getStrength(form.password);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email.trim())        { setError('Email is required'); return; }
    if (!form.company_name.trim()) { setError('Company name is required'); return; }
    if (!form.password)            { setError('Password is required'); return; }
    if (form.password.length < 8)  { setError('Password must be at least 8 characters'); return; }
    setLoading(true); setError(null);
    try {
      const supabase = getSupabase();
      const { data, error: signupErr } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: { data: { company_name: form.company_name.trim() }, emailRedirectTo: `${window.location.origin}/dashboard` },
      });
      if (signupErr) throw signupErr;
      if (data.user) {
        await supabase.from('users').upsert({
          id: data.user.id, email: form.email.trim(), company_name: form.company_name.trim(),
          plan: 'Free', onboarded: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
        }, { onConflict: 'id' });
      }
      if (data.session) window.location.replace('/dashboard');
      else setDone(true);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Signup failed';
      setError(msg.includes('already registered') || msg.includes('already been registered') ? 'This email is already registered. Try signing in instead.' : msg);
    } finally { setLoading(false); }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '12px 16px', border: '1.5px solid #e2e8f0', borderRadius: 12,
    fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none',
    transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };

  const pageStyle: React.CSSProperties = {
    marginLeft: 'var(--nx-ml,0px)', marginTop: 'var(--nx-mt,0px)', width: 'var(--nx-w,100%)',
    minHeight: '100vh', display: 'flex',
    background: 'linear-gradient(135deg,#f0f4ff 0%,#e8eeff 50%,#f0f6ff 100%)',
    fontFamily: "'Inter','DM Sans',system-ui,sans-serif",
  };

  const planMeta = {
    Free: { badge: null, tagline: 'Start free. No credit card required.', features: ['3 shipments','50 farmers total','10 satellite checks','3 DDS statements','Farm map view','Basic dashboard'] },
    Pro:  { badge: { text: 'You selected Pro', color: '#7c3aed', bg: '#f5f3ff' }, tagline: 'Pro plan — full EUDR compliance suite.', features: ['200 shipments','5,000 farmers','2,000 satellite checks','AI Compliance Advisor','Certificate PDF','Supplier portal','Priority support'] },
    Enterprise: { badge: { text: 'Enterprise enquiry', color: '#d97706', bg: '#fff7ed' }, tagline: 'Our team will reach out to set up your account.', features: ['Unlimited everything','Custom integrations','Dedicated account manager','SLA guarantee','White-label option'] },
  };
  const meta = planMeta[plan];

  if (done) return (
    <div style={{ ...pageStyle, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ background: '#fff', borderRadius: 24, padding: 48, maxWidth: 440, width: '100%', textAlign: 'center', boxShadow: '0 8px 48px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg,#eff6ff,#dbeafe)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: 32 }}>📧</div>
        <h2 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 12px', letterSpacing: '-0.02em' }}>Check your email</h2>
        <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.75, margin: '0 0 8px' }}>We sent a confirmation link to</p>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 28px', wordBreak: 'break-all' }}>{form.email}</p>
        <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 28px', lineHeight: 1.6 }}>Click the link in your email to activate your account. Check spam if you don&apos;t see it.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <a href="/login" style={{ padding: '11px 24px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 12, fontSize: 14, fontWeight: 600, color: '#374151', textDecoration: 'none' }}>Sign in instead</a>
          <button onClick={() => setDone(false)} style={{ padding: '11px 24px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>Try again</button>
        </div>
      </div>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );

  return (
    <div style={pageStyle}>

      {/* ── Brand panel ─────────────────────────────────────────── */}
      <div id="nx-brand-panel" style={{ flex: '0 0 400px', background: 'linear-gradient(155deg,#0d1f4e 0%,#162d75 40%,#1e3fa3 80%,#2563eb 100%)', padding: '48px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1.5px,transparent 1.5px)', backgroundSize: '32px 32px', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '-10%', right: '-15%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle,rgba(96,165,250,0.2) 0%,transparent 65%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative' }}>
          <a href="/" style={{ display: 'inline-block', marginBottom: 48, textDecoration: 'none' }}>
            <img src="/images/naturexpress-eudr-logo.png" alt="NatureXpress EUDR"
              style={{ height: 40, filter: 'brightness(0) invert(1)', opacity: 0.95 }}
              onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            />
          </a>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 100, padding: '7px 16px', marginBottom: 24 }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', animation: 'nx-pulse 2s ease infinite' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#fca5a5', letterSpacing: '0.06em', textTransform: 'uppercase' }}>EUDR enforcement is active now</span>
          </div>

          <h2 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 26, fontWeight: 800, color: '#fff', lineHeight: 1.2, letterSpacing: '-0.03em', margin: '0 0 16px' }}>
            {plan === 'Free' ? 'Start free. Get compliant in 48 hours.' : plan === 'Pro' ? 'Go Pro. Full compliance workflow.' : 'Enterprise-grade EUDR compliance.'}
          </h2>
          <p style={{ fontSize: 14, color: '#bfdbfe', lineHeight: 1.7, margin: '0 0 32px' }}>{meta.tagline}</p>

          <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: '18px 20px', marginBottom: 28 }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.09em', margin: '0 0 12px' }}>{plan} plan includes:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {meta.features.map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'rgba(74,222,128,0.2)', border: '1px solid rgba(74,222,128,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#4ade80" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <span style={{ fontSize: 13, color: '#bfdbfe' }}>{f}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[{ num: '1,200+', label: 'Farmers verified' },{ num: '340+', label: 'DDS generated' },{ num: '98.6%', label: 'Compliance rate' }].map(s => (
              <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#93c5fd' }}>{s.label}</span>
                <span style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 18, fontWeight: 800, color: '#fff' }}>{s.num}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['🔒 AES-256','🛡️ GDPR','🇪🇺 EU Reg. 2023/1115'].map(t => (
              <span key={t} style={{ fontSize: 10, color: '#93c5fd', background: 'rgba(255,255,255,0.08)', padding: '4px 10px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.1)' }}>{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Form panel ──────────────────────────────────────────── */}
      <div id="nx-signup-wrap" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(16px,4vw,48px)' }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          <div id="nx-mobile-logo" style={{ textAlign: 'center', marginBottom: 32, display: 'none' }}>
            <a href="/"><img src="/images/naturexpress-eudr-logo.png" alt="NatureXpress EUDR" style={{ height: 36, objectFit: 'contain' }} /></a>
          </div>

          <div id="nx-signup-card" style={{ background: '#fff', borderRadius: 22, boxShadow: '0 4px 48px rgba(0,0,0,0.09),0 0 0 1px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            {meta.badge && (
              <div style={{ background: meta.badge.bg, padding: '10px 32px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: meta.badge.color }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: meta.badge.color, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{meta.badge.text}</span>
              </div>
            )}
            <div style={{ padding: '28px 32px 0' }}>
              <h1 style={{ fontFamily: "'Outfit',system-ui,sans-serif", fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.03em' }}>Create your account</h1>
              <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 28px' }}>Already have an account?{' '}<a href="/login" style={{ color: '#1a56db', fontWeight: 600, textDecoration: 'none' }}>Sign in →</a></p>
            </div>
            <div id="nx-signup-form" style={{ padding: '0 32px 28px' }}>
              {error && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 14px', marginBottom: 20 }}>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  <span style={{ fontSize: 13, color: '#b91c1c', lineHeight: 1.5 }}>{error}</span>
                </div>
              )}
              <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>Company name</label>
                  <input type="text" value={form.company_name} onChange={set('company_name')}
                    placeholder="Coorg Coffee Exports Pvt. Ltd." autoFocus autoComplete="organization"
                    style={inp} onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>Work email</label>
                  <input type="email" value={form.email} onChange={set('email')}
                    placeholder="you@company.com" autoComplete="email"
                    style={inp} onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input type={showPw ? 'text' : 'password'} value={form.password} onChange={set('password')}
                      placeholder="Min. 8 characters" autoComplete="new-password"
                      style={{ ...inp, paddingRight: 48 }} onFocus={focusIn} onBlur={focusOut} />
                    <button type="button" onClick={() => setShowPw(p => !p)}
                      style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
                      {showPw
                        ? <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                        : <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>
                  {form.password.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                        {[1,2,3,4,5].map(i => <div key={i} style={{ flex: 1, height: 3, borderRadius: 99, background: i <= strength.score ? strength.color : '#e2e8f0', transition: 'background 0.2s' }} />)}
                      </div>
                      <p style={{ fontSize: 11, color: strength.color, fontWeight: 600, margin: 0 }}>
                        {strength.label} password
                        {strength.score < 3 && <span style={{ color: '#94a3b8', fontWeight: 400 }}> — add uppercase, numbers, or symbols</span>}
                      </p>
                    </div>
                  )}
                </div>
                <button type="submit" disabled={loading}
                  style={{ padding: '14px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 20px rgba(26,86,219,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, transition: 'all 0.15s', marginTop: 4 }}
                  onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; }}>
                  {loading ? <><div style={{ width: 18, height: 18, border: '2.5px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Creating account…</> : 'Create free account →'}
                </button>
                <p style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', lineHeight: 1.6, margin: 0 }}>
                  By creating an account you agree to our{' '}<a href="/terms" style={{ color: '#1a56db', textDecoration: 'none' }}>Terms of Service</a>{' '}and{' '}<a href="/privacy" style={{ color: '#1a56db', textDecoration: 'none' }}>Privacy Policy</a>
                </p>
              </form>
            </div>
            <div style={{ padding: '16px 32px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Already have an account?{' '}<a href="/login" style={{ color: '#1a56db', fontWeight: 700, textDecoration: 'none' }}>Sign in</a></p>
              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>Free · No credit card</span>
            </div>
          </div>
        </div>
      </div>

      {/* ══ ENTERPRISE RESPONSIVE CSS — 5 breakpoints ═══════════ */}
      <style>{`
        @keyframes nx-spin  { to { transform: rotate(360deg); } }
        @keyframes nx-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.5)} 50%{box-shadow:0 0 0 7px rgba(239,68,68,0)} }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-brand-panel { flex: 0 0 440px !important; }
        }

        /* 768–1023px tablet landscape: hide brand panel */
        @media (max-width: 1023px) {
          #nx-brand-panel { display: none !important; }
          #nx-mobile-logo { display: block !important; }
          #nx-signup-wrap { padding: 32px 24px !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-brand-panel { display: none !important; }
          #nx-mobile-logo { display: block !important; }
          #nx-signup-wrap { padding: 20px 16px !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-signup-wrap { padding: 18px 14px !important; align-items: flex-start !important; padding-top: 24px !important; }
          #nx-signup-card { border-radius: 16px !important; }
          #nx-signup-card > div:nth-child(2) { padding: 20px 18px 0 !important; }
          #nx-signup-form { padding: 0 18px 22px !important; }
          #nx-signup-card > div:last-child  { padding: 12px 18px !important; }
        }

        /* 320–479px small phone (iPhone SE, Galaxy A series) */
        @media (max-width: 479px) {
          #nx-signup-wrap { padding: 14px 10px !important; }
          #nx-signup-card { border-radius: 14px !important; }
          #nx-signup-card > div:nth-child(2) { padding: 18px 14px 0 !important; }
          #nx-signup-form { padding: 0 14px 18px !important; }
          #nx-signup-card > div:last-child  { padding: 12px 14px !important; flex-direction: column !important; }
          #nx-signup-card h1 { font-size: 20px !important; }
        }
      `}</style>
    </div>
  );
}
