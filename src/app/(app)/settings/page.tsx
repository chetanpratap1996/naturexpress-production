'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

type Tab = 'profile' | 'plan' | 'security';

// ─── Plan feature data — matches plan_limits table exactly ────────────────────
const PLAN_DATA: Record<string, {
  color: string; bg: string; border: string;
  shipments: string; farmers: string; satellite: string; dds: string;
  features: string[]; upgradeAvailable: boolean;
}> = {
  Free: {
    color: '#64748b', bg: '#f8fafc', border: '#e2e8f0',
    shipments: '3', farmers: '50', satellite: '10 / month', dds: '3',
    features: ['Farm map view', 'Compliance dashboard', 'Basic satellite checks'],
    upgradeAvailable: true,
  },
  Basic: {
    color: '#1a56db', bg: '#eff6ff', border: '#bfdbfe',
    shipments: '20', farmers: '500', satellite: '200 / month', dds: '20',
    features: ['All Free features', 'Bulk CSV import', 'Compliance certificate PDF', 'Supplier self-service portal'],
    upgradeAvailable: true,
  },
  Pro: {
    color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe',
    shipments: '200', farmers: '5,000', satellite: '2,000 / month', dds: '200',
    features: ['All Basic features', 'AI compliance advisor (Claude)', 'Farm map + realtime tracking', 'Priority support'],
    upgradeAvailable: false,
  },
  Enterprise: {
    color: '#d97706', bg: '#fffbeb', border: '#fde68a',
    shipments: 'Unlimited', farmers: 'Unlimited', satellite: 'Unlimited', dds: 'Unlimited',
    features: ['All Pro features', 'Custom integrations', 'Dedicated account manager', 'SLA guarantee', 'Audit-ready reports'],
    upgradeAvailable: false,
  },
};

// ─── SVG icons (no lucide-react) ─────────────────────────────────────────────
const IcoSave   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>;
const IcoLogout = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IcoOk     = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoUp     = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="18 15 12 9 6 15"/></svg>;
const IcoProfile= () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IcoPlan   = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>;
const IcoLock   = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
const IcoPhoto  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;

export default function SettingsPage() {
  const router   = useRouter();
  const { user, loading, logout, refreshUser } = useApp();
  const [tab, setTab]       = useState<Tab>('profile');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoPreview, setLogoPreview]     = useState<string | null>(null);

  const [form, setForm] = useState({
    company_name:    '',
    contact_person:  '',
    company_phone:   '',
    company_city:    '',
    company_state:   '',
    company_pincode: '',
    company_gstin:   '',
    company_eori:    '',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  const loadProfile = useCallback(async () => {
    if (!user?.id) return;
    const uid = user.id;
    const { data } = await supabase
      .from('users')
      .select('company_name,contact_person,company_phone,company_city,company_state,company_pincode,company_gstin,company_eori,logo_url')
      .eq('id', uid)
      .single();
    if (data) {
      setForm({
        company_name:    data.company_name    ?? '',
        contact_person:  data.contact_person  ?? '',
        company_phone:   data.company_phone   ?? '',
        company_city:    data.company_city    ?? '',
        company_state:   data.company_state   ?? '',
        company_pincode: data.company_pincode ?? '',
        company_gstin:   data.company_gstin   ?? '',
        company_eori:    data.company_eori    ?? '',
      });
      if (data.logo_url) setLogoPreview(data.logo_url);
    }
  }, [user?.id]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  async function save() {
    setSaving(true); setError(null);
    const { error: e } = await supabase
      .from('users')
      .update({ ...form, updated_at: new Date().toISOString() })
      .eq('id', user!.id);
    if (e) setError(e.message);
    else {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      await refreshUser();
    }
    setSaving(false);
  }

  async function uploadLogo(file: File) {
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5 MB'); return;
    }
    setUploadingLogo(true); setError(null);
    const ext  = file.name.split('.').pop();
    const path = `${user!.id}/logo.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('company-assets')
      .upload(path, file, { upsert: true });
    if (uploadErr) { setError(uploadErr.message); setUploadingLogo(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('company-assets').getPublicUrl(path);
    await supabase.from('users').update({ logo_url: publicUrl }).eq('id', user!.id);
    setLogoPreview(publicUrl);
    setSaved(true); setTimeout(() => setSaved(false), 3000);
    setUploadingLogo(false);
    await refreshUser();
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const inp: React.CSSProperties = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 11,
    fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none',
    transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  const plan     = (user.plan ?? 'Free') as string;
  const planData = PLAN_DATA[plan] ?? PLAN_DATA.Free;

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile',  label: 'Profile',  icon: <IcoProfile /> },
    { id: 'plan',     label: 'Plan',     icon: <IcoPlan />    },
    { id: 'security', label: 'Security', icon: <IcoLock />    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div id="nx-settings-hdr" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => router.push('/dashboard')}
            style={{ fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '8px 10px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, minHeight: 40 }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
            <span id="nx-settings-back-label">Dashboard</span>
          </button>
          <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Settings</h1>
        </div>
      </div>

      <div id="nx-settings-content" style={{ maxWidth: 900, margin: '0 auto', padding: '24px 24px' }}>
        <div id="nx-settings-layout" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

          {/* ── Sidebar nav ────────────────────────────────────────────────── */}
          <nav id="nx-settings-tabs" style={{ width: 180, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4, position: 'sticky', top: 90 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 9, textAlign: 'left', padding: '10px 14px', borderRadius: 11, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: tab === t.id ? 700 : 500, background: tab === t.id ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: tab === t.id ? '#fff' : '#64748b', transition: 'all 0.15s', fontFamily: 'inherit' }}
                onMouseEnter={e => { if (tab !== t.id) (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
                onMouseLeave={e => { if (tab !== t.id) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}>
                {t.icon} {t.label}
              </button>
            ))}

            {/* Plan badge in sidebar */}
            <div style={{ marginTop: 16, padding: '12px 14px', background: planData.bg, border: `1px solid ${planData.border}`, borderRadius: 12 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: planData.color, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 4px' }}>Current Plan</p>
              <p style={{ fontSize: 14, fontWeight: 800, color: planData.color, margin: 0 }}>{plan}</p>
              {planData.upgradeAvailable && (
                <button onClick={() => router.push('/plans')}
                  style={{ marginTop: 8, width: '100%', padding: '6px', background: planData.color, color: '#fff', border: 'none', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Upgrade →
                </button>
              )}
            </div>
          </nav>

          {/* ── Main content ─────────────────────────────────────────────────── */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Toast messages */}
            {saved && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '11px 16px', fontSize: 13, fontWeight: 600, color: '#15803d' }}>
                <IcoOk /> Changes saved successfully
              </div>
            )}
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '11px 16px', fontSize: 13, color: '#b91c1c' }}>{error}</div>
            )}

            {/* ══ TAB: PROFILE ════════════════════════════════════════════════ */}
            {tab === 'profile' && (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, overflow: 'hidden' }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9' }}>
                  <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Company profile</h2>
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Appears on DDS submissions, certificates, and EUDR filings</p>
                </div>
                <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

                  {/* Logo upload */}
                  <div>
                    <label style={lbl}>Company logo</label>
                    <div id="nx-logo-upload" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 64, height: 64, borderRadius: 12, border: '2px solid #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                        {logoPreview
                          ? <img src={logoPreview} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                          : <div style={{ color: '#cbd5e1' }}><IcoPhoto /></div>}
                      </div>
                      <div>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 16px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', background: '#fff' }}>
                          <IcoPhoto />
                          {uploadingLogo ? 'Uploading…' : 'Upload logo'}
                          <input type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }}
                            onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
                        </label>
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: '6px 0 0' }}>PNG, JPG or WebP · Max 5 MB · Recommended 160×44 px</p>
                      </div>
                    </div>
                  </div>

                  {/* Company name */}
                  <div>
                    <label style={lbl}>Company name</label>
                    <input style={inp} value={form.company_name} onChange={set('company_name')} onFocus={focusIn} onBlur={focusOut} placeholder="Pratwi Solutions Pvt Ltd" />
                  </div>

                  <div id="nx-settings-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <label style={lbl}>Contact person</label>
                      <input style={inp} value={form.contact_person} onChange={set('contact_person')} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                      <label style={lbl}>Phone</label>
                      <input style={inp} value={form.company_phone} onChange={set('company_phone')} onFocus={focusIn} onBlur={focusOut} placeholder="+91 98765 43210" />
                    </div>
                    <div>
                      <label style={lbl}>City</label>
                      <input style={inp} value={form.company_city} onChange={set('company_city')} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                      <label style={lbl}>State</label>
                      <input style={inp} value={form.company_state} onChange={set('company_state')} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                      <label style={lbl}>Pincode</label>
                      <input style={inp} value={form.company_pincode} onChange={set('company_pincode')} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                      <label style={lbl}>GSTIN</label>
                      <input style={{ ...inp, fontFamily: 'monospace' }} placeholder="29AABCC1234A1Z5"
                        value={form.company_gstin}
                        onChange={e => setForm(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))}
                        onFocus={focusIn} onBlur={focusOut} />
                    </div>
                  </div>

                  {/* EORI Number — required for EU TRACES NT */}
                  <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 12, padding: '16px 18px' }}>
                    <label style={{ ...lbl, color: '#1d4ed8' }}>EORI Number <span style={{ color: '#ef4444' }}>*</span> <span style={{ fontSize: 10, fontWeight: 500, color: '#3b82f6', textTransform: 'none', letterSpacing: 0 }}>Required for EU TRACES NT</span></label>
                    <input style={{ ...inp, fontFamily: 'monospace', background: '#fff', borderColor: '#bfdbfe' }} placeholder="IN1234567890123"
                      value={form.company_eori}
                      onChange={e => setForm(p => ({ ...p, company_eori: e.target.value.toUpperCase() }))}
                      onFocus={focusIn} onBlur={focusOut} />
                    <p style={{ fontSize: 11, color: '#3b82f6', margin: '6px 0 0', lineHeight: 1.5 }}>
                      Economic Operators Registration and Identification number. Required by the EU to submit Due Diligence Statements on the TRACES NT portal.
                      <a href="https://taxation-customs.ec.europa.eu/customs-4/customs-procedures-import-and-export-0/customs-procedures/economic-operators-registration-and-identification-number-eori_en" target="_blank" rel="noopener" style={{ color: '#1a56db', fontWeight: 600, marginLeft: 4 }}>Learn more →</a>
                    </p>
                  </div>

                  <div>
                    <label style={lbl}>Email (account)</label>
                    <input style={{ ...inp, opacity: 0.6, cursor: 'not-allowed' }} value={user.email} disabled />
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '5px 0 0' }}>Email cannot be changed here. Contact support.</p>
                  </div>
                </div>
                <div style={{ padding: '14px 24px', background: '#f8faff', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                  <button onClick={save} disabled={saving}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving ? 'none' : '0 2px 12px rgba(26,86,219,0.35)' }}>
                    <IcoSave /> {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
            )}

            {/* ══ TAB: PLAN ═══════════════════════════════════════════════════ */}
            {tab === 'plan' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Current plan card */}
                <div style={{ background: '#fff', border: `2px solid ${planData.border}`, borderRadius: 18, overflow: 'hidden' }}>
                  <div style={{ background: planData.bg, padding: '18px 24px', borderBottom: `1px solid ${planData.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 700, color: planData.color, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 4px' }}>Current Plan</p>
                      <p style={{ fontSize: 22, fontWeight: 900, color: planData.color, margin: 0, letterSpacing: '-0.01em' }}>{plan}</p>
                      {user.billingPeriod && plan !== 'Free' && plan !== 'Enterprise' && (
                        <p style={{ fontSize: 12, color: planData.color, opacity: 0.7, margin: '3px 0 0', textTransform: 'capitalize' }}>
                          {user.billingPeriod} billing
                          {user.planEndsAt && ` · Renews ${new Date(user.planEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                        </p>
                      )}
                    </div>
                    {planData.upgradeAvailable && (
                      <button onClick={() => router.push('/plans')}
                        style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '11px 22px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(124,58,237,0.35)' }}>
                        <IcoUp /> Upgrade to Pro →
                      </button>
                    )}
                  </div>
                  <div style={{ padding: '20px 24px' }}>
                    {/* Limit meters */}
                    <div id="nx-plan-meters" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 18 }}>
                      {[
                        { label: 'Shipments',  val: planData.shipments },
                        { label: 'Farmers',    val: planData.farmers },
                        { label: 'Satellite',  val: planData.satellite },
                        { label: 'DDS',        val: planData.dds },
                      ].map(m => (
                        <div key={m.label} style={{ background: planData.bg, border: `1px solid ${planData.border}`, borderRadius: 11, padding: '12px 14px' }}>
                          <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 5px' }}>{m.label}</p>
                          <p style={{ fontSize: 16, fontWeight: 800, color: planData.color, margin: 0 }}>{m.val}</p>
                        </div>
                      ))}
                    </div>
                    {/* Features included */}
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 10px' }}>Included features</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                      {planData.features.map(f => (
                        <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#374151' }}>
                          <div style={{ color: planData.color }}><IcoOk /></div> {f}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Billing info (non-Free only) */}
                {plan !== 'Free' && (
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 24px' }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 14px' }}>Billing information</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {[
                        { label: 'Billing cycle', val: user.billingPeriod ? (user.billingPeriod === 'annual' ? 'Annual (20% discount)' : 'Monthly') : '—' },
                        { label: 'Plan started',  val: user.planStartedAt ? new Date(user.planStartedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—' },
                        { label: 'Next renewal',  val: user.planEndsAt ? new Date(user.planEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—' },
                      ].map(row => (
                        <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid #f8faff', fontSize: 13 }}>
                          <span style={{ color: '#64748b' }}>{row.label}</span>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>{row.val}</span>
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '14px 0 0' }}>
                      To cancel or modify your subscription, contact us at <a href="mailto:billing@naturexpress.in" style={{ color: '#1a56db' }}>billing@naturexpress.in</a>
                    </p>
                  </div>
                )}

                {/* Upgrade prompt for Free */}
                {plan === 'Free' && (
                  <div id="nx-upgrade-banner" style={{ background: 'linear-gradient(135deg,#0d1f4e,#162d75)', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 800, color: '#fff', margin: '0 0 6px' }}>Ready to go beyond the free limits?</p>
                      <p style={{ fontSize: 13, color: '#93c5fd', margin: 0, lineHeight: 1.5 }}>
                        Pro gives you 200 shipments, 5,000 farmers, AI advisor, and unlimited DDS — starting ₹4,999/month.
                      </p>
                    </div>
                    <button onClick={() => router.push('/plans')}
                      style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '12px 24px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(124,58,237,0.4)', whiteSpace: 'nowrap' }}>
                      View Pro plan →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ══ TAB: SECURITY ═══════════════════════════════════════════════ */}
            {tab === 'security' && (
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 18, overflow: 'hidden' }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9' }}>
                  <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: 0 }}>Security settings</h2>
                </div>
                <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {/* Password reset */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: '1px solid #f1f5f9', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Password</p>
                      <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Send a reset link to {user.email}</p>
                    </div>
                    <button
                      onClick={async () => {
                        if (!user?.email) return;
                        await supabase.auth.resetPasswordForEmail(user.email);
                        setSaved(true);
                        setTimeout(() => setSaved(false), 3000);
                      }}
                      style={{ padding: '9px 16px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                      Send reset email
                    </button>
                  </div>

                  {/* Account info */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: '1px solid #f1f5f9', gap: 12 }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Account email</p>
                      <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>{user.email}</p>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, background: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0', padding: '4px 12px', borderRadius: 20 }}>Verified</span>
                  </div>

                  {/* Sign out */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Sign out</p>
                      <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Sign out of your account on this device</p>
                    </div>
                    <button onClick={logout}
                      style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 16px', border: '1.5px solid #fecaca', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#ef4444', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                      <IcoLogout /> Sign out
                    </button>
                  </div>

                  {/* Danger zone */}
                  <div style={{ marginTop: 8, padding: '16px 20px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#b91c1c', margin: '0 0 4px' }}>Danger zone</p>
                    <p style={{ fontSize: 12, color: '#7f1d1d', margin: '0 0 12px', lineHeight: 1.5 }}>
                      Deleting your account will permanently remove all shipments, farmers, DDS records, and certificates. This cannot be undone.
                    </p>
                    <button onClick={() => {
                      if (confirm('Are you absolutely sure? This will delete ALL your data permanently.')) {
                        window.open('mailto:support@naturexpress.in?subject=Account+Deletion+Request&body=Please+delete+my+account+for+' + encodeURIComponent(user.email), '_blank');
                      }
                    }}
                      style={{ padding: '8px 16px', background: 'none', border: '1.5px solid #ef4444', borderRadius: 9, fontSize: 13, fontWeight: 600, color: '#ef4444', cursor: 'pointer', fontFamily: 'inherit' }}>
                      Request account deletion
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes nx-spin{to{transform:rotate(360deg)}}
        *{box-sizing:border-box}
        @media (max-width: 1023px) {
          #nx-settings-layout {
            flex-direction: column !important;
          }
          #nx-settings-tabs {
            width: 100% !important;
            flex-direction: row !important;
            overflow-x: auto !important;
            gap: 8px !important;
            padding-bottom: 4px !important;
            position: static !important;
            border-bottom: 1px solid #e2e8f0 !important;
          }
          #nx-settings-tabs > * {
            flex-shrink: 0 !important;
            min-width: auto !important;
          }
        }
        @media (max-width: 767px) {
          #nx-settings-hdr { padding: 0 14px !important; }
          #nx-settings-content {
            padding: 14px !important;
          }
          #nx-settings-form-grid {
            grid-template-columns: 1fr !important;
          }
          #nx-logo-upload {
            width: 100% !important;
            flex-direction: column !important;
            align-items: flex-start !important;
          }
          #nx-plan-meters {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          #nx-upgrade-banner {
            padding: 16px !important;
          }
        }
        @media (max-width: 479px) {
          #nx-settings-back-label { display: none !important; }
          #nx-plan-meters { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </div>
  );
}
