'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

interface Step {
  number: number;
  title: string;
  subtitle: string;
  icon: string;
}

const STEPS: Step[] = [
  { number: 1, title: 'Company profile',    subtitle: 'Set up your exporter details',    icon: '🏢' },
  { number: 2, title: 'Add first farmer',   subtitle: 'Register a farm GPS location',    icon: '🌱' },
  { number: 3, title: 'Satellite check',    subtitle: 'Verify deforestation compliance', icon: '🛰️' },
  { number: 4, title: 'Generate DDS',       subtitle: 'Create your first EU filing',     icon: '📋' },
];

const INDIAN_STATES = [
  'Andhra Pradesh','Assam','Bihar','Goa','Gujarat','Karnataka','Kerala',
  'Madhya Pradesh','Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu',
  'Telangana','Uttar Pradesh','Uttarakhand','West Bengal',
];

export default function OnboardingWizard() {
  const router = useRouter();
  const { user } = useApp();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [farmerId, setFarmerId] = useState<string | null>(null);
  const [shipmentId, setShipmentId] = useState<string | null>(null);
  const [satResult, setSatResult] = useState<{ status: string; deforestation_detected: boolean } | null>(null);

  // Step 1 form
  const [profile, setProfile] = useState({
    company_name: user?.companyName || '',
    contact_person: '',
    company_phone: '',
    company_city: '',
    company_state: 'Karnataka',
    company_gstin: '',
  });

  // Step 2 form
  const [farmer, setFarmer] = useState({
    farmer_name: '',
    village: '',
    district: '',
    state: 'Karnataka',
    gps_latitude: '',
    gps_longitude: '',
    land_area_hectares: '',
    crop_type: 'Coffee',
  });

  const inp = 'w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all bg-gray-50 focus:bg-white';
  const sel = inp;

  // ── Step 1: Save company profile ─────────────────────────────────────────
  async function saveProfile() {
    if (!profile.company_name.trim()) { setError('Company name is required'); return; }
    setSaving(true); setError(null);
    try {
      const { error: e } = await supabase.from('users').update({
        company_name: profile.company_name.trim(),
        contact_person: profile.contact_person || null,
        company_phone: profile.company_phone || null,
        company_city: profile.company_city || null,
        company_state: profile.company_state || null,
        company_gstin: profile.company_gstin || null,
        updated_at: new Date().toISOString(),
      }).eq('id', user!.id);
      if (e) throw e;
      setStep(2);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to save') }
    finally { setSaving(false); }
  }

  // ── Step 2: Create shipment + add farmer ──────────────────────────────────
  async function addFarmer() {
    if (!farmer.farmer_name.trim()) { setError('Farmer name is required'); return; }
    const lat = parseFloat(farmer.gps_latitude);
    const lng = parseFloat(farmer.gps_longitude);
    const area = parseFloat(farmer.land_area_hectares);
    if (isNaN(lat) || isNaN(lng)) { setError('Invalid GPS coordinates'); return; }
    if (isNaN(area) || area <= 0) { setError('Invalid land area'); return; }

    setSaving(true); setError(null);
    try {
      // Create a demo shipment
      const { data: shipment, error: se } = await supabase.from('shipments').insert({
        user_id: user!.id,
        shipment_name: `${profile.company_name || 'My'} First Shipment`,
        product_type: farmer.crop_type,
        destination_country: 'Germany',
        farmer_count: 1,
        total_land_area: area,
        status: 'draft',
        payment_status: 'unpaid',
        amount_paid: 0,
      }).select('id').single();
      if (se) throw se;
      setShipmentId(shipment.id);

      // Add the farmer
      const { data: f, error: fe } = await supabase.from('shipment_farmers').insert({
        shipment_id: shipment.id,
        user_id: user!.id,
        farmer_name: farmer.farmer_name.trim(),
        village: farmer.village || null,
        district: farmer.district || null,
        state: farmer.state || null,
        gps_latitude: lat,
        gps_longitude: lng,
        land_area_hectares: area,
        crop_type: farmer.crop_type,
        gps_verified: false,
        satellite_status: 'pending',
        deforestation_detected: false,
      }).select('id').single();
      if (fe) throw fe;
      setFarmerId(f.id);
      setStep(3);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to add farmer') }
    finally { setSaving(false); }
  }

  // ── Step 3: Run satellite check ───────────────────────────────────────────
  async function runSatelliteCheck() {
    if (!farmerId) return;
    setSaving(true); setError(null);
    try {
      const { data, error: e } = await supabase.rpc('trigger_satellite_check', {
        p_farmer_id: farmerId,
        p_user_id: user!.id,
      });
      if (e) throw e;
      setSatResult({ status: data.status, deforestation_detected: data.deforestation_detected });
      setStep(4);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Satellite check failed') }
    finally { setSaving(false); }
  }

  // ── Step 4: Mark onboarded + redirect ─────────────────────────────────────
  async function finish(goToDDS: boolean) {
    setSaving(true);
    await supabase.from('users').update({ onboarded: true }).eq('id', user!.id);
    if (goToDDS) router.push('/dds/new');
    else router.push('/dashboard');
    // Force reload to update AppContext user.onboarded
    window.location.reload();
  }

  async function skipOnboarding() {
    await supabase.from('users').update({ onboarded: true }).eq('id', user!.id);
    window.location.reload();
  }

  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      {/* Backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,30,61,0.75)', backdropFilter: 'blur(6px)' }} />

      {/* Modal */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 560, background: '#fff', borderRadius: 20, boxShadow: '0 24px 80px rgba(0,0,0,0.25)', overflow: 'hidden', fontFamily: "'Inter', system-ui, sans-serif" }}>

        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #0f1e3d 0%, #1a3a6e 60%, #1a56db 100%)', padding: '24px 28px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <p style={{ margin: '0 0 3px', fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Welcome to NatureXpress</p>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#fff' }}>Let&apos;s get you set up</h2>
            </div>
            <button onClick={skipOnboarding} style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, color: '#93c5fd', fontSize: 11, padding: '5px 12px', cursor: 'pointer', fontWeight: 600 }}>
              Skip for now
            </button>
          </div>

          {/* Step indicators */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            {STEPS.map(s => (
              <div key={s.number} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700,
                  background: s.number < step ? '#22c55e' : s.number === step ? '#fff' : 'rgba(255,255,255,0.1)',
                  color: s.number < step ? '#fff' : s.number === step ? '#1a56db' : '#64748b',
                  border: s.number === step ? 'none' : s.number < step ? 'none' : '1px solid rgba(255,255,255,0.2)',
                  boxShadow: s.number === step ? '0 0 0 3px rgba(255,255,255,0.3)' : 'none',
                  transition: 'all 0.3s',
                }}>
                  {s.number < step ? '✓' : s.number}
                </div>
                <span style={{ fontSize: 9, color: s.number === step ? '#bfdbfe' : 'rgba(255,255,255,0.4)', textAlign: 'center', lineHeight: 1.2 }}>{s.title}</span>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 99 }}>
            <div style={{ height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, #22c55e, #4ade80)', borderRadius: 99, transition: 'width 0.5s ease' }} />
          </div>
        </div>

        {/* Step content */}
        <div style={{ padding: '24px 28px' }}>

          {/* Step indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
              {STEPS[step - 1].icon}
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>{STEPS[step - 1].title}</p>
              <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{STEPS[step - 1].subtitle}</p>
            </div>
          </div>

          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#dc2626' }}>
              {error}
            </div>
          )}

          {/* ── Step 1: Company profile ─────────────────────────────── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Company name *</label>
                <input className={inp} value={profile.company_name} onChange={e => setProfile(p => ({ ...p, company_name: e.target.value }))} placeholder="e.g. Coorg Coffee Exports Pvt. Ltd." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Contact person</label>
                  <input className={inp} value={profile.contact_person} onChange={e => setProfile(p => ({ ...p, contact_person: e.target.value }))} placeholder="Your name" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Phone</label>
                  <input className={inp} value={profile.company_phone} onChange={e => setProfile(p => ({ ...p, company_phone: e.target.value }))} placeholder="+91 98765 43210" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>City</label>
                  <input className={inp} value={profile.company_city} onChange={e => setProfile(p => ({ ...p, company_city: e.target.value }))} placeholder="Chikmagalur" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>State</label>
                  <select className={sel} value={profile.company_state} onChange={e => setProfile(p => ({ ...p, company_state: e.target.value }))}>
                    {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>GSTIN (optional)</label>
                <input className={inp} value={profile.company_gstin} onChange={e => setProfile(p => ({ ...p, company_gstin: e.target.value.toUpperCase() }))} placeholder="29AABCC1234A1Z5" style={{ fontFamily: 'monospace' }} />
              </div>
            </div>
          )}

          {/* ── Step 2: Add farmer ──────────────────────────────────── */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '10px 14px', fontSize: 12, color: '#1e40af' }}>
                💡 Add one of your coffee farmers to demonstrate the satellite verification process
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="col-span-2" style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Farmer name *</label>
                  <input className={inp} value={farmer.farmer_name} onChange={e => setFarmer(p => ({ ...p, farmer_name: e.target.value }))} placeholder="Rajesh Kumar" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Village</label>
                  <input className={inp} value={farmer.village} onChange={e => setFarmer(p => ({ ...p, village: e.target.value }))} placeholder="Kadakola" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>District</label>
                  <input className={inp} value={farmer.district} onChange={e => setFarmer(p => ({ ...p, district: e.target.value }))} placeholder="Chikmagalur" />
                </div>
              </div>

              {/* GPS */}
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 14px' }}>
                <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#14532d', textTransform: 'uppercase', letterSpacing: '0.07em' }}>📍 GPS coordinates *</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 10, color: '#166534', marginBottom: 4 }}>Latitude</label>
                    <input style={{ width: '100%', padding: '8px 10px', border: '1px solid #86efac', borderRadius: 8, fontSize: 13, fontFamily: 'monospace', background: '#fff', outline: 'none' }}
                      type="number" step="any" placeholder="13.3161" value={farmer.gps_latitude} onChange={e => setFarmer(p => ({ ...p, gps_latitude: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 10, color: '#166534', marginBottom: 4 }}>Longitude</label>
                    <input style={{ width: '100%', padding: '8px 10px', border: '1px solid #86efac', borderRadius: 8, fontSize: 13, fontFamily: 'monospace', background: '#fff', outline: 'none' }}
                      type="number" step="any" placeholder="75.7720" value={farmer.gps_longitude} onChange={e => setFarmer(p => ({ ...p, gps_longitude: e.target.value }))} />
                  </div>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: 10, color: '#166534' }}>Open Google Maps → long press on the farm → copy the numbers shown</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Land area (ha) *</label>
                  <input className={inp} type="number" step="0.01" placeholder="2.5" value={farmer.land_area_hectares} onChange={e => setFarmer(p => ({ ...p, land_area_hectares: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 5 }}>Crop type</label>
                  <select className={sel} value={farmer.crop_type} onChange={e => setFarmer(p => ({ ...p, crop_type: e.target.value }))}>
                    {['Coffee','Cocoa','Soy','Palm Oil','Timber','Rubber'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Satellite check ─────────────────────────────── */}
          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '8px 0 16px' }}>
              {saving ? (
                <div>
                  <div style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <span style={{ fontSize: 28 }}>🛰️</span>
                    <div style={{ position: 'absolute', inset: -4, borderRadius: '50%', border: '3px solid transparent', borderTopColor: '#1a56db', animation: 'nx-spin 0.8s linear infinite' }} />
                  </div>
                  <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>Scanning satellite imagery…</p>
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Checking GPS coordinates against 2020 forest baseline</p>
                </div>
              ) : (
                <>
                  <div style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🛰️</div>
                  <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>Ready to verify {farmer.farmer_name || 'your farmer'}</p>
                  <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 16px', lineHeight: 1.6 }}>
                    This will check the GPS coordinates against global satellite imagery databases to verify no deforestation occurred after December 31, 2020.
                  </p>
                  <div style={{ background: '#f8faff', border: '1px solid #e0e9ff', borderRadius: 10, padding: '10px 14px', textAlign: 'left', marginBottom: 8 }}>
                    <p style={{ margin: 0, fontSize: 12, color: '#374151' }}>
                      <strong>📍 Farm location:</strong> {farmer.gps_latitude}, {farmer.gps_longitude}<br />
                      <strong>🌿 Farmer:</strong> {farmer.farmer_name} · {farmer.land_area_hectares} ha
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Step 4: Result + DDS ────────────────────────────────── */}
          {step === 4 && (
            <div>
              {satResult && (
                <div style={{ background: satResult.status === 'compliant' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${satResult.status === 'compliant' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 12, padding: '16px', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span style={{ fontSize: 28 }}>{satResult.status === 'compliant' ? '✅' : '⚠️'}</span>
                    <div>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: satResult.status === 'compliant' ? '#14532d' : '#7f1d1d' }}>
                        {satResult.status === 'compliant' ? 'Farm is EUDR compliant!' : 'Compliance issue detected'}
                      </p>
                      <p style={{ margin: 0, fontSize: 11, color: satResult.status === 'compliant' ? '#166534' : '#991b1b' }}>
                        {satResult.status === 'compliant'
                          ? 'No deforestation detected after December 31, 2020'
                          : 'Deforestation activity may have been detected on this plot'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '14px', marginBottom: 16 }}>
                <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, color: '#1e40af' }}>🎉 You&apos;re almost ready to export!</p>
                <p style={{ margin: 0, fontSize: 12, color: '#1e40af', lineHeight: 1.6 }}>
                  Your setup is complete. Next, generate a <strong>Due Diligence Statement (DDS)</strong> — the XML document required by EU customs for EUDR compliance.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => finish(true)}
                  style={{ flex: 1, background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '12px', fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(26,86,219,0.3)' }}>
                  Generate my first DDS →
                </button>
                <button onClick={() => finish(false)}
                  style={{ padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: 10, background: '#f8fafc', color: '#64748b', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  Go to dashboard
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer / CTA */}
        {step < 4 && (
          <div style={{ padding: '0 28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {step > 1 ? (
              <button onClick={() => { setStep(s => s - 1); setError(null); }}
                style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer' }}>
                ← Back
              </button>
            ) : <div />}

            <button
              onClick={step === 1 ? saveProfile : step === 2 ? addFarmer : runSatelliteCheck}
              disabled={saving}
              style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 2px 10px rgba(26,86,219,0.3)' }}>
              {saving ? (
                <><div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', animation: 'nx-spin 0.7s linear infinite' }} /> Processing…</>
              ) : step === 3 ? '🛰️ Run satellite check' : 'Continue →'}
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
