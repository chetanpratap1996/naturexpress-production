'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ── 4 steps — Step 1 now asks ONLY for company name ──────────────────────────
const STEPS = [
  { number: 1, title: 'Company name',    subtitle: 'One field, takes 5 seconds',         icon: '🏢' },
  { number: 2, title: 'Add first farmer', subtitle: 'Register a farm GPS location',       icon: '🌱' },
  { number: 3, title: 'Satellite check',  subtitle: 'Verify deforestation compliance',    icon: '🛰️' },
  { number: 4, title: "You're ready",     subtitle: 'Generate your first DDS filing',     icon: '🎉' },
];

const INDIAN_STATES = [
  'Andhra Pradesh','Assam','Bihar','Goa','Gujarat','Karnataka','Kerala',
  'Madhya Pradesh','Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu',
  'Telangana','Uttar Pradesh','Uttarakhand','West Bengal',
];

export default function OnboardingWizard() {
  const router  = useRouter();
  const appCtx  = useApp();
  const user    = appCtx?.user;
  // Safe fallback: refreshUser may not exist in older AppContext deployments
  const refreshUser = (appCtx as {refreshUser?: () => Promise<void>})?.refreshUser;

  const [step, setStep]     = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [farmerId, setFarmerId]   = useState<string | null>(null);
  const [satResult, setSatResult] = useState<{ status: string; deforestation_detected: boolean } | null>(null);

  // Step 1: ONLY company name — everything else goes to Settings
  const [companyName, setCompanyName] = useState(user?.companyName || '');

  // Step 2: Farmer data
  const [farmer, setFarmer] = useState({
    farmer_name:        '',
    village:            '',
    district:           '',
    state:              'Karnataka',
    gps_latitude:       '',
    gps_longitude:      '',
    land_area_hectares: '',
    crop_type:          'Coffee',
  });

  // ── Shared input styles ───────────────────────────────────────────────────
  const inp: React.CSSProperties = {
    width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 11,
    fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none',
    fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 };

  // ── Mark onboarded in DB + update context ─────────────────────────────────
  async function markOnboarded() {
    if (!user?.id) return;
    await supabase.from('users').update({ onboarded: true }).eq('id', user.id);
    // Try refreshUser if available, otherwise fall back to hard reload
    if (typeof refreshUser === 'function') {
      await refreshUser();
    } else {
      window.location.href = '/dashboard';
    }
  }

  // ── Skip — works even if refreshUser doesn't exist in old AppContext ───────
  async function skipOnboarding() {
    if (!user?.id) {
      // No user loaded yet, just navigate
      router.push('/dashboard');
      return;
    }
    setSaving(true);
    try {
      await markOnboarded();
      router.push('/dashboard');
    } catch {
      // Even if DB update fails, let the user proceed
      router.push('/dashboard');
    } finally {
      setSaving(false);
    }
  }

  // ── Step 1: Save company name only ────────────────────────────────────────
  async function saveCompanyName() {
    if (!user?.id) return;
    const uid = user.id;
    if (!companyName.trim()) { setError('Please enter your company name'); return; }
    setSaving(true); setError(null);
    try {
      const { error: e } = await supabase.from('users').update({
        company_name: companyName.trim(),
        updated_at:   new Date().toISOString(),
      }).eq('id', uid);
      if (e) throw e;
      setStep(2);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to save'); }
    finally { setSaving(false); }
  }

  // ── Step 2: Create shipment + add farmer ──────────────────────────────────
  async function addFarmer() {
    if (!user?.id) return;
    const uid = user.id;
    if (!farmer.farmer_name.trim()) { setError('Farmer name is required'); return; }
    const lat = parseFloat(farmer.gps_latitude), lng = parseFloat(farmer.gps_longitude), area = parseFloat(farmer.land_area_hectares);
    if (isNaN(lat) || isNaN(lng)) { setError('Invalid GPS coordinates — check the numbers'); return; }
    if (isNaN(area) || area <= 0) { setError('Invalid land area — must be greater than 0'); return; }
    setSaving(true); setError(null);
    try {
      const { data: shipment, error: se } = await supabase.from('shipments').insert({
        user_id:             uid,
        shipment_name:       `${companyName || 'My'} First Shipment`,
        product_type:        farmer.crop_type,
        destination_country: 'Germany',
        farmer_count:        1,
        total_land_area:     area,
        status:              'draft',
        payment_status:      'unpaid',
        amount_paid:         0,
      }).select('id').single();
      if (se) throw se;

      const { data: f, error: fe } = await supabase.from('shipment_farmers').insert({
        shipment_id:          shipment.id,
        user_id:              uid,
        farmer_name:          farmer.farmer_name.trim(),
        village:              farmer.village  || null,
        district:             farmer.district || null,
        state:                farmer.state    || null,
        gps_latitude:         lat,
        gps_longitude:        lng,
        land_area_hectares:   area,
        crop_type:            farmer.crop_type,
        gps_verified:         false,
        satellite_status:     'pending',
        deforestation_detected: false,
      }).select('id').single();
      if (fe) throw fe;
      setFarmerId(f.id);
      setStep(3);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to add farmer'); }
    finally { setSaving(false); }
  }

  // ── Step 3: Run satellite check ───────────────────────────────────────────
  async function runSatelliteCheck() {
    if (!farmerId || !user?.id) return;
    const uid = user.id;
    setSaving(true); setError(null);
    try {
      const { data, error: e } = await supabase.rpc('trigger_satellite_check', {
        p_farmer_id: farmerId,
        p_user_id:   uid,
      });
      if (e) throw e;
      setSatResult({ status: data.status, deforestation_detected: data.deforestation_detected });
      setStep(4);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Satellite check failed'); }
    finally { setSaving(false); }
  }

  // ── Step 4: Finish ────────────────────────────────────────────────────────
  async function finish(goToDDS: boolean) {
    setSaving(true);
    await markOnboarded();
    router.push(goToDDS ? '/dds/new' : '/dashboard');
  }

  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>
      {/* Backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,30,61,0.78)', backdropFilter: 'blur(6px)' }} />

      {/* Modal card */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 540, background: '#fff', borderRadius: 22, boxShadow: '0 28px 90px rgba(0,0,0,0.28)', overflow: 'hidden' }}>

        {/* ── Gradient header ──────────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(135deg,#0f1e3d 0%,#1a3a6e 55%,#1a56db 100%)', padding: '26px 28px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700 }}>Welcome to NatureXpress EUDR</p>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#fff', letterSpacing: '-0.01em' }}>Let&apos;s get you set up</h2>
            </div>
            {/* Skip button — always works, even if DB update fails */}
            <button
              onClick={skipOnboarding}
              disabled={saving}
              style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 9, color: '#bfdbfe', fontSize: 12, padding: '6px 14px', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s', opacity: saving ? 0.5 : 1 }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.22)'; (e.currentTarget as HTMLButtonElement).style.color = '#fff'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.14)'; (e.currentTarget as HTMLButtonElement).style.color = '#bfdbfe'; }}>
              Skip for now
            </button>
          </div>

          {/* Step bubbles */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 18 }}>
            {STEPS.map((s, i) => (
              <div key={s.number} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, position: 'relative' }}>
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div style={{ position: 'absolute', top: 16, left: '50%', width: '100%', height: 2, background: s.number < step ? 'rgba(74,222,128,0.6)' : 'rgba(255,255,255,0.15)', zIndex: 0 }} />
                )}
                <div style={{ position: 'relative', zIndex: 1, width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, background: s.number < step ? '#22c55e' : s.number === step ? '#fff' : 'rgba(255,255,255,0.12)', color: s.number < step ? '#fff' : s.number === step ? '#1a56db' : 'rgba(255,255,255,0.5)', border: s.number === step ? 'none' : s.number < step ? 'none' : '1.5px solid rgba(255,255,255,0.2)', boxShadow: s.number === step ? '0 0 0 4px rgba(255,255,255,0.25)' : 'none', transition: 'all 0.3s' }}>
                  {s.number < step ? '✓' : s.number}
                </div>
                <span style={{ fontSize: 9, color: s.number === step ? '#bfdbfe' : 'rgba(255,255,255,0.35)', textAlign: 'center', lineHeight: 1.3, fontWeight: s.number === step ? 700 : 400 }}>{s.title}</span>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div style={{ height: 3, background: 'rgba(255,255,255,0.12)', borderRadius: 99 }}>
            <div style={{ height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg,#22c55e,#4ade80)', borderRadius: 99, transition: 'width 0.5s ease' }} />
          </div>
        </div>

        {/* ── Step content ──────────────────────────────────────────────────── */}
        <div style={{ padding: '26px 28px 20px' }}>

          {/* Step icon + title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
            <div style={{ width: 44, height: 44, borderRadius: 13, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{STEPS[step-1].icon}</div>
            <div>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.01em' }}>{STEPS[step-1].title}</p>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{STEPS[step-1].subtitle}</p>
            </div>
          </div>

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 13, color: '#dc2626' }}>
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {error}
            </div>
          )}

          {/* ── Step 1: Just company name ────────────────────────────────── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={lbl}>Company / Exporter name <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                style={inp}
                autoFocus
                value={companyName}
                onChange={e => { setCompanyName(e.target.value); setError(null); }}
                onFocus={focusIn} onBlur={focusOut}
                onKeyDown={e => { if (e.key === 'Enter' && companyName.trim()) saveCompanyName(); }}
                placeholder="e.g. Coorg Coffee Exports Pvt. Ltd."
              />
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0' }}>
                You can add your full company profile (GSTIN, phone, address) in Settings anytime.
              </p>
            </div>
          )}

          {/* ── Step 2: Add farmer ────────────────────────────────────────── */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '11px 14px', fontSize: 12, color: '#1e40af' }}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                Add one of your coffee farmers — we&apos;ll run a satellite check and show you the result live
              </div>

              <div>
                <label style={lbl}>Farmer name <span style={{ color: '#ef4444' }}>*</span></label>
                <input style={inp} value={farmer.farmer_name} onChange={e => setFarmer(p => ({...p,farmer_name:e.target.value}))} onFocus={focusIn} onBlur={focusOut} placeholder="Rajesh Kumar" autoFocus />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={lbl}>Village</label>
                  <input style={inp} value={farmer.village} onChange={e => setFarmer(p => ({...p,village:e.target.value}))} onFocus={focusIn} onBlur={focusOut} placeholder="Kadakola" />
                </div>
                <div>
                  <label style={lbl}>District</label>
                  <input style={inp} value={farmer.district} onChange={e => setFarmer(p => ({...p,district:e.target.value}))} onFocus={focusIn} onBlur={focusOut} placeholder="Chikmagalur" />
                </div>
              </div>

              {/* GPS box */}
              <div style={{ background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 12, padding: '14px 16px' }}>
                <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#14532d', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  GPS Coordinates <span style={{ color: '#ef4444' }}>*</span>
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ ...lbl, color: '#166534' }}>Latitude</label>
                    <input style={{ ...inp, fontFamily: 'monospace', borderColor: '#86efac', background: '#fff' }} type="number" step="any" placeholder="13.3161" value={farmer.gps_latitude} onChange={e => setFarmer(p => ({...p,gps_latitude:e.target.value}))} onFocus={e=>{e.target.style.borderColor='#16a34a';e.target.style.boxShadow='0 0 0 3px rgba(22,163,74,0.12)';}} onBlur={e=>{e.target.style.borderColor='#86efac';e.target.style.boxShadow='none';}} />
                  </div>
                  <div>
                    <label style={{ ...lbl, color: '#166534' }}>Longitude</label>
                    <input style={{ ...inp, fontFamily: 'monospace', borderColor: '#86efac', background: '#fff' }} type="number" step="any" placeholder="75.7720" value={farmer.gps_longitude} onChange={e => setFarmer(p => ({...p,gps_longitude:e.target.value}))} onFocus={e=>{e.target.style.borderColor='#16a34a';e.target.style.boxShadow='0 0 0 3px rgba(22,163,74,0.12)';}} onBlur={e=>{e.target.style.borderColor='#86efac';e.target.style.boxShadow='none';}} />
                  </div>
                </div>
                <p style={{ margin: '8px 0 0', fontSize: 11, color: '#166534' }}>Open Google Maps → long press on the farm → copy the numbers shown</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={lbl}>Land area (ha) <span style={{ color: '#ef4444' }}>*</span></label>
                  <input style={inp} type="number" step="0.01" placeholder="2.5" value={farmer.land_area_hectares} onChange={e => setFarmer(p => ({...p,land_area_hectares:e.target.value}))} onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div>
                  <label style={lbl}>Crop type</label>
                  <select style={{ ...inp, appearance: 'none' }} value={farmer.crop_type} onChange={e => setFarmer(p => ({...p,crop_type:e.target.value}))} onFocus={focusIn} onBlur={focusOut}>
                    {['Coffee','Cocoa','Soy','Palm Oil','Timber','Rubber'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Satellite check ────────────────────────────────────── */}
          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '4px 0 12px' }}>
              {saving ? (
                <div>
                  <div style={{ width: 70, height: 70, margin: '0 auto 18px', borderRadius: '50%', background: 'linear-gradient(135deg,#eff6ff,#e0e9ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', fontSize: 30 }}>
                    🛰️
                    <div style={{ position: 'absolute', inset: -5, borderRadius: '50%', border: '3px solid transparent', borderTopColor: '#1a56db', borderRightColor: '#1a56db', animation: 'nx-spin 0.9s linear infinite' }} />
                  </div>
                  <p style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Scanning satellite imagery…</p>
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.6 }}>Checking against global forest cover data<br/>since December 31, 2020</p>
                </div>
              ) : (
                <div>
                  <div style={{ width: 70, height: 70, margin: '0 auto 18px', borderRadius: '50%', background: 'linear-gradient(135deg,#eff6ff,#e0e9ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>🛰️</div>
                  <p style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.01em' }}>Ready to verify {farmer.farmer_name || 'this farm'}</p>
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 18px', lineHeight: 1.6 }}>
                    We&apos;ll check these GPS coordinates against global satellite data<br />to verify no deforestation occurred after December 31, 2020.
                  </p>
                  <div style={{ background: '#f8faff', border: '1px solid #e2e8f0', borderRadius: 11, padding: '12px 16px', textAlign: 'left', display: 'inline-block', minWidth: 260 }}>
                    <p style={{ margin: 0, fontSize: 12, color: '#374151', lineHeight: 1.8 }}>
                      <strong>Farm location:</strong> <span style={{ fontFamily: 'monospace' }}>{farmer.gps_latitude}, {farmer.gps_longitude}</span><br />
                      <strong>Farmer:</strong> {farmer.farmer_name}<br />
                      <strong>Area:</strong> {farmer.land_area_hectares} ha · {farmer.crop_type}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Step 4: Result ───────────────────────────────────────────────── */}
          {step === 4 && (
            <div>
              {satResult && (
                <div style={{ background: satResult.status === 'compliant' ? '#f0fdf4' : '#fef2f2', border: `1.5px solid ${satResult.status === 'compliant' ? '#86efac' : '#fca5a5'}`, borderRadius: 14, padding: '18px 20px', marginBottom: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: satResult.status === 'compliant' ? '#22c55e' : '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
                      {satResult.status === 'compliant' ? '✅' : '⚠️'}
                    </div>
                    <div>
                      <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 800, color: satResult.status === 'compliant' ? '#14532d' : '#7f1d1d', letterSpacing: '-0.01em' }}>
                        {satResult.status === 'compliant' ? 'Farm is EUDR compliant!' : 'Compliance issue detected'}
                      </p>
                      <p style={{ margin: 0, fontSize: 12, color: satResult.status === 'compliant' ? '#166534' : '#991b1b', lineHeight: 1.5 }}>
                        {satResult.status === 'compliant'
                          ? 'No deforestation detected after December 31, 2020. This farm qualifies for EU export.'
                          : 'Potential deforestation activity detected on this plot. Review before filing a DDS.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: '16px 18px', marginBottom: 20 }}>
                <p style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 800, color: '#1e40af', letterSpacing: '-0.01em' }}>Setup complete — you&apos;re ready to export!</p>
                <p style={{ margin: 0, fontSize: 12, color: '#1e40af', lineHeight: 1.6 }}>
                  Next step: generate a <strong>Due Diligence Statement (DDS)</strong> — the XML document required by EU customs for EUDR compliance. It takes under 2 minutes.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => finish(true)} disabled={saving}
                  style={{ flex: 1, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 11, padding: '13px', fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 16px rgba(26,86,219,0.35)', fontFamily: 'inherit', opacity: saving ? 0.7 : 1, transition: 'opacity 0.15s' }}>
                  Generate my first DDS →
                </button>
                <button onClick={() => finish(false)} disabled={saving}
                  style={{ padding: '13px 18px', border: '1.5px solid #e2e8f0', borderRadius: 11, background: '#f8fafc', color: '#64748b', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                  Dashboard
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer nav ─────────────────────────────────────────────────────── */}
        {step < 4 && (
          <div style={{ padding: '0 28px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {step > 1 ? (
              <button onClick={() => { setStep(s => s - 1); setError(null); }}
                style={{ background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Back
              </button>
            ) : <div />}

            <button
              onClick={step === 1 ? saveCompanyName : step === 2 ? addFarmer : runSatelliteCheck}
              disabled={saving || (step === 1 && !companyName.trim())}
              style={{ background: (saving || (step === 1 && !companyName.trim())) ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 24px', fontSize: 13, fontWeight: 700, cursor: (saving || (step === 1 && !companyName.trim())) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: (saving || (step === 1 && !companyName.trim())) ? 'none' : '0 3px 12px rgba(26,86,219,0.3)', fontFamily: 'inherit', transition: 'all 0.15s' }}>
              {saving ? (
                <><div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', animation: 'nx-spin 0.7s linear infinite' }}/> Processing…</>
              ) : step === 3 ? (
                <>
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>
                  Run satellite check
                </>
              ) : 'Continue →'}
            </button>
          </div>
        )}
      </div>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
