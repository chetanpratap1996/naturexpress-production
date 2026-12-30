'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  FloppyDisk,
  SignOut,
  Check,
  ArrowUp,
  UserCircle,
  CreditCard,
  LockKey,
  Image as ImageIcon,
  CaretLeft,
  CaretRight,
  PlugsConnected,
} from '@phosphor-icons/react';
import TracesSettingsPanel from '@/components/TracesSettingsPanel';

type Tab = 'profile' | 'plan' | 'traces' | 'security';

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
    color: '#0f4c3a', bg: '#eaf2ee', border: '#cce0d6',
    shipments: '15 / quarter', farmers: '500 unique', satellite: '1,000 / quarter', dds: '15 / quarter',
    features: ['All trial features', 'Bulk CSV import', 'GPS Polygon Fixer & Field App', 'Supplier portal links'],
    upgradeAvailable: true,
  },
  Growth: {
    color: '#0f4c3a', bg: '#eaf2ee', border: '#cce0d6',
    shipments: '15 / quarter', farmers: '500 unique', satellite: '1,000 / quarter', dds: '15 / quarter',
    features: ['500 unique verified farms', 'Bulk CSV import', 'GPS Polygon Fixer & Field App', 'Supplier portal links'],
    upgradeAvailable: true,
  },
  Pro: {
    color: '#7c3aed', bg: '#faf5ff', border: '#ddd6fe',
    shipments: '60 / year', farmers: '2,500 unique', satellite: '5,000 / year', dds: '60 / year',
    features: ['All Growth features', 'Two-Lane Aggregator Silos', 'EU Buyer Verification Passport', '5-Year Audit Vault'],
    upgradeAvailable: false,
  },
  Enterprise: {
    color: '#d97706', bg: '#fffbeb', border: '#fde68a',
    shipments: '1,000 / year', farmers: '10,000+ unique', satellite: '25,000+ / year', dds: '1,000 / year',
    features: ['All Pro features', 'Custom ERP/API integrations', 'Dedicated account manager', 'Technical Accuracy SLA'],
    upgradeAvailable: false,
  },
};

// ─── Phosphor duotone icons ───────────────────────────────────────────────────
const IcoSave    = () => <FloppyDisk size={15} weight="duotone" />;
const IcoLogout  = () => <SignOut size={15} weight="duotone" />;
const IcoOk      = () => <Check size={13} weight="bold" />;
const IcoUp      = () => <ArrowUp size={14} weight="bold" />;
const IcoProfile = () => <UserCircle size={16} weight="duotone" />;
const IcoPlan    = () => <CreditCard size={16} weight="duotone" />;
const IcoLock    = () => <LockKey size={16} weight="duotone" />;
const IcoTraces  = () => <PlugsConnected size={16} weight="duotone" />;
const IcoPhoto   = () => <ImageIcon size={17} weight="duotone" />;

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

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase
      .from('users')
      .select('company_name,contact_person,company_phone,company_city,company_state,company_pincode,company_gstin,company_eori,logo_url')
      .eq('id', userId)
      .single()
      .then(({ data }) => {
        if (!active || !data) return;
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
      });
    return () => { active = false; };
  }, [userId]);

  async function save() {
    if (!user?.id) return;
    const trimmedEori = form.company_eori.trim().toUpperCase();
    if (trimmedEori && !/^[A-Z]{2}[A-Z0-9]{1,15}$/.test(trimmedEori)) {
      setError('EORI must start with a 2-letter country code followed by 1–15 alphanumeric characters (e.g. IN1234567890123).');
      return;
    }
    setSaving(true); setError(null);
    const cleaned = {
      company_name:    form.company_name.trim(),
      contact_person:  form.contact_person.trim(),
      company_phone:   form.company_phone.trim(),
      company_city:    form.company_city.trim(),
      company_state:   form.company_state.trim(),
      company_pincode: form.company_pincode.trim(),
      company_gstin:   form.company_gstin.trim().toUpperCase(),
      company_eori:    trimmedEori,
    };
    const { error: e } = await supabase
      .from('users')
      .update({ ...cleaned, updated_at: new Date().toISOString() })
      .eq('id', user.id);
    if (e) setError(e.message);
    else {
      setForm(cleaned);
      setSaved(true);
      toast.success('Company profile saved');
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
  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#0f4c3a'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 };

  if (loading) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f4' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  const plan     = (user.plan ?? 'Free') as string;
  const planData = PLAN_DATA[plan] ?? PLAN_DATA.Free;

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile',  label: 'Profile',   icon: <IcoProfile /> },
    { id: 'plan',     label: 'Plan',      icon: <IcoPlan />    },
    { id: 'traces',   label: 'TRACES NT', icon: <IcoTraces />  },
    { id: 'security', label: 'Security',  icon: <IcoLock />    },
  ];

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div id="nx-settings-hdr" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => router.push('/dashboard')}
            style={{ fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '8px 10px', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, minHeight: 40 }}>
            <CaretLeft size={14} weight="bold" />
            <span id="nx-settings-back-label">Dashboard</span>
          </button>
          <CaretRight size={12} weight="bold" color="#cbd5e1" />
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Settings</h1>
        </div>
      </div>

      <div id="nx-settings-content" style={{ maxWidth: 900, margin: '0 auto', padding: '24px 24px' }}>
        <div id="nx-settings-layout" style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

          {/* ── Sidebar nav ────────────────────────────────────────────────── */}
          <div id="nx-settings-rail" style={{ width: 190, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 14, position: 'sticky', top: 24 }}>
            <nav id="nx-settings-tabs" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 9, textAlign: 'left', padding: '10px 14px', borderRadius: 11, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: tab === t.id ? 700 : 500, background: tab === t.id ? '#0f4c3a' : 'transparent', color: tab === t.id ? '#fff' : '#5c635e', transition: 'all 0.15s', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
                  onMouseEnter={e => { if (tab !== t.id) (e.currentTarget as HTMLButtonElement).style.background = '#f2f1ec'; }}
                  onMouseLeave={e => { if (tab !== t.id) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}>
                  {t.icon} {t.label}
                </button>
              ))}
            </nav>

            {/* Plan badge (desktop rail only — avoids cluttering mobile tab bar) */}
            <div id="nx-settings-plan-card" style={{ padding: '12px 14px', background: planData.bg, border: `1px solid ${planData.border}`, borderRadius: 12 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: planData.color, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 4px' }}>Current Plan</p>
              <p style={{ fontSize: 14, fontWeight: 800, color: planData.color, margin: 0 }}>{plan}</p>
              {planData.upgradeAvailable && (
                <button onClick={() => router.push('/plans')}
                  style={{ marginTop: 8, width: '100%', padding: '7px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Upgrade →
                </button>
              )}
            </div>
          </div>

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
                  <div style={{ background: '#eaf2ee', border: '1.5px solid #cce0d6', borderRadius: 12, padding: '16px 18px' }}>
                    <label style={{ ...lbl, color: '#0f4c3a' }}>EORI Number <span style={{ color: '#b91c1c' }}>*</span> <span style={{ fontSize: 10, fontWeight: 500, color: '#166534', textTransform: 'none', letterSpacing: 0 }}>Required for EU TRACES NT</span></label>
                    <input style={{ ...inp, fontFamily: 'monospace', background: '#fff', borderColor: '#cce0d6' }} placeholder="IN1234567890123"
                      value={form.company_eori}
                      onChange={e => setForm(p => ({ ...p, company_eori: e.target.value.toUpperCase() }))}
                      onFocus={focusIn} onBlur={focusOut} />
                    <p style={{ fontSize: 11, color: '#166534', margin: '6px 0 0', lineHeight: 1.5 }}>
                      Economic Operators Registration and Identification number. Required by the EU to submit Due Diligence Statements on the TRACES NT portal.
                      <a href="https://taxation-customs.ec.europa.eu/customs-4/customs-procedures-import-and-export-0/customs-procedures/economic-operators-registration-and-identification-number-eori_en" target="_blank" rel="noopener" style={{ color: '#0f4c3a', fontWeight: 600, marginLeft: 4 }}>Learn more →</a>
                    </p>
                  </div>

                  <div>
                    <label style={lbl}>Email (account)</label>
                    <input style={{ ...inp, opacity: 0.6, cursor: 'not-allowed' }} value={user.email} disabled />
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '5px 0 0' }}>Email cannot be changed here. Contact support.</p>
                  </div>
                </div>
                <div style={{ padding: '14px 24px', background: '#f7f7f4', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                  <button onClick={save} disabled={saving}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: saving ? '#94a3b8' : '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving ? 'none' : '0 2px 10px rgba(15,76,58,0.24)' }}>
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
                        style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 20px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(15,76,58,0.24)' }}>
                        <IcoUp /> Upgrade plan →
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
                        <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid #f7f7f4', fontSize: 13 }}>
                          <span style={{ color: '#64748b' }}>{row.label}</span>
                          <span style={{ fontWeight: 600, color: '#0f172a' }}>{row.val}</span>
                        </div>
                      ))}
                    </div>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '14px 0 0' }}>
                      To cancel or modify your subscription, contact us at <a href="mailto:billing@naturexpress.in" style={{ color: '#0f4c3a' }}>billing@naturexpress.in</a>
                    </p>
                  </div>
                )}

                {/* Upgrade prompt for Free */}
                {plan === 'Free' && (
                  <div id="nx-upgrade-banner" style={{ background: '#0d1411', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 800, color: '#fff', margin: '0 0 6px' }}>Ready to export EU-ready dossiers?</p>
                      <p style={{ fontSize: 13, color: '#cbd5e1', margin: 0, lineHeight: 1.5 }}>
                        Growth (₹24,999/qtr) and Pro Annual (₹89,000/yr) unlock up to 2,500 unique farms, 5,000 Sentinel-2 checks, and EU Buyer Passports.
                      </p>
                    </div>
                    <button onClick={() => router.push('/plans')}
                      style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '12px 24px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 11, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                      View Plans →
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
                      toast.warning('Delete ALL your data permanently?', {
                        action: {
                          label: 'Confirm Request',
                          onClick: () => {
                            window.open('mailto:support@naturexpress.in?subject=Account+Deletion+Request&body=Please+delete+my+account+for+' + encodeURIComponent(user.email), '_blank');
                          },
                        },
                      });
                    }}
                      style={{ padding: '8px 16px', background: 'none', border: '1.5px solid #ef4444', borderRadius: 9, fontSize: 13, fontWeight: 600, color: '#ef4444', cursor: 'pointer', fontFamily: 'inherit' }}>
                      Request account deletion
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ══ TAB: TRACES NT ══════════════════════════════════════════════ */}
            {tab === 'traces' && <TracesSettingsPanel />}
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
          #nx-settings-rail {
            width: 100% !important;
            position: static !important;
          }
          #nx-settings-tabs {
            width: 100% !important;
            flex-direction: row !important;
            overflow-x: auto !important;
            gap: 8px !important;
            padding-bottom: 8px !important;
            border-bottom: 1px solid #e5e4de !important;
          }
          #nx-settings-tabs > * {
            flex-shrink: 0 !important;
            min-width: auto !important;
          }
          #nx-settings-plan-card {
            display: none !important;
          }
        }
        @media (max-width: 767px) {
          #nx-settings-hdr { position: static !important; padding: 10px 14px !important; height: auto !important; min-height: 54px !important; flex-wrap: wrap !important; }
          #nx-settings-content {
            padding: 12px !important;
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
