'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Check, LockKey } from '@phosphor-icons/react';
import { CelebrateBurst } from '@/components/CelebrateBurst';
import { playErrorThud, playScanComplete, playTap } from '@/lib/microFeedback';
import {
  computeCentroid,
  computePolygonAreaHectares,
  simplifyPolygonRing,
  type GeoJSONPolygon,
} from '@/lib/geojsonUtils';

const PolygonDrawer = dynamic(() => import('@/components/PolygonDrawer'), { ssr: false });

interface PortalContext {
  supplier_name: string | null;
  farmer_name:   string | null;
  village:       string | null;
  district:      string | null;
  state:         string | null;
  allowed_fields: string[];
  expires_at:    string;
  already_submitted: boolean;
}

const PORTAL_I18N = {
  en: {
    title: 'Farm Data Submission',
    subtitle: 'Secure portal for EUDR compliance data collection',
    privacy: 'Used strictly for EU export traceability & compliance.',
    gpsBtn: '📍 Use My Current GPS',
    walkBtn: '🚶 Walk Boundary (Offline GPS)',
    cultivatorLbl: 'Cultivation / Land Status',
    landownerLbl: 'Registered Landowner Name (if leased/ancestral)',
    submitBtn: 'Submit Farm Data ✓',
  },
  hi: {
    title: 'खेत डेटा जमा करें',
    subtitle: 'EU निर्यात सत्यापन के लिए सुरक्षित पोर्टल',
    privacy: 'केवल EU निर्यात जांच के लिए — टैक्स या सरकारी उपयोग के लिए नहीं।',
    gpsBtn: '📍 मेरा वर्तमान GPS लें',
    walkBtn: '🚶 खेत की सीमा चलकर मापें (Offline)',
    cultivatorLbl: 'खेती / भूमि की स्थिति',
    landownerLbl: 'भूमि मालिक का नाम (यदि पट्टे/पैतृक पर हो)',
    submitBtn: 'डेटा जमा करें ✓',
  },
  kn: {
    title: 'ತೋಟದ ಮಾಹಿತಿ ಸಲ್ಲಿಸಿ',
    subtitle: 'EU ರಫ್ತು ಪರಿಶೀಲನೆಗಾಗಿ ಸುರಕ್ಷಿತ ಪೋರ್ಟಲ್',
    privacy: 'EU ರಫ್ತು ಪರಿಶೀಲನೆಗೆ ಮಾತ್ರ — ತೆರಿಗೆ ಉದ್ದೇಶಕ್ಕಾಗಿ ಅಲ್ಲ.',
    gpsBtn: '📍 ನನ್ನ ಪ್ರಸ್ತುತ GPS ಪಡೆಯಿರಿ',
    walkBtn: '🚶 ತೋಟದ ಗಡಿ ನಡೆದು ಅಳೆಯಿರಿ (Offline)',
    cultivatorLbl: 'ಸಾಗುವಳಿ / ಭೂಮಿಯ ಸ್ಥಿತಿ',
    landownerLbl: 'ಭೂಮಾಲೀಕರ ಹೆಸರು (ಗುತ್ತಿಗೆ/ಪಿತ್ರಾರ್ಜಿತವಾಗಿದ್ದರೆ)',
    submitBtn: 'ಮಾಹಿತಿ ಸಲ್ಲಿಸಿ ✓',
  },
  ml: {
    title: 'കൃഷിയിട വിവരങ്ങൾ നൽകുക',
    subtitle: 'EU കയറ്റുമതി പരിശോധനയ്ക്കുള്ള സുരക്ഷിത പോർട്ടൽ',
    privacy: 'EU കയറ്റുമതി ആവശ്യത്തിന് മാത്രം — നികുതി ആവശ്യങ്ങൾക്കല്ല.',
    gpsBtn: '📍 ഇപ്പോഴത്തെ GPS എടുക്കുക',
    walkBtn: '🚶 അതിർത്തി നടന്ന് അളക്കുക (Offline)',
    cultivatorLbl: 'കൃഷി / ഭൂമി അവസ്ഥ',
    landownerLbl: 'ഭൂവുടമയുടെ പേര് (പാട്ടം/കുടുംബ സ്വത്താണെങ്കിൽ)',
    submitBtn: 'വിവരങ്ങൾ സമർപ്പിക്കുക ✓',
  },
  ta: {
    title: 'பண்ணை விவரங்களை சமர்ப்பிக்கவும்',
    subtitle: 'EU ஏற்றுமதி சரிபார்ப்புக்கான பாதுகாப்பான தளம்',
    privacy: 'EU ஏற்றுமதி சரிபார்ப்பிற்கு மட்டுமே — வரி நோக்கத்திற்கல்ல.',
    gpsBtn: '📍 எனது தற்போதைய GPS',
    walkBtn: '🚶 எல்லையை நடந்து அளவிடவும் (Offline)',
    cultivatorLbl: 'சாகுபடி / நில நிலை',
    landownerLbl: 'நில உரிமையாளர் பெயர் (குத்தகை/பூர்வீக நிலம் எனில்)',
    submitBtn: 'சமர்ப்பிக்கவும் ✓',
  },
} as const;

type PortalLang = keyof typeof PORTAL_I18N;

function SupplierPortalContent() {
  const params = useSearchParams();
  const token  = params.get('token');

  const [ctx, setCtx]         = useState<PortalContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [lang, setLang] = useState<PortalLang>('en');
  const t = PORTAL_I18N[lang];
  const [form, setForm]       = useState({
    gps_latitude: '', gps_longitude: '', land_area_hectares: '', certification: '', notes: '',
    cultivator_type: 'owner', landowner_name: '',
  });
  const [polygon, setPolygon] = useState<GeoJSONPolygon | null>(null);
  const [showPolyDrawer, setShowPolyDrawer] = useState(false);
  const [locating, setLocating] = useState(false);
  const [walking, setWalking] = useState(false);
  const [walkPoints, setWalkPoints] = useState<number[][]>([]);
  const watchIdRef = useRef<number | null>(null);

  // Restore offline draft if connectivity dropped in the field
  useEffect(() => {
    if (!token) return;
    try {
      const saved = localStorage.getItem(`nx_supplier_draft_${token}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.form) setForm(parsed.form);
        if (parsed.polygon) setPolygon(parsed.polygon);
      }
    } catch { /* ignore */ }
  }, [token]);

  useEffect(() => {
    if (!token || submitted) return;
    try {
      localStorage.setItem(`nx_supplier_draft_${token}`, JSON.stringify({ form, polygon }));
    } catch { /* ignore */ }
  }, [token, form, polygon, submitted]);

  function toggleWalkBoundary() {
    if (!navigator.geolocation) { setError('GPS not supported on this device'); return; }
    if (walking) {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setWalking(false);
      if (walkPoints.length >= 3) {
        const ring = simplifyPolygonRing(walkPoints);
        const poly: GeoJSONPolygon = { type: 'Polygon', coordinates: [ring] };
        const centroid = computeCentroid(poly);
        const areaHa = computePolygonAreaHectares(ring);
        setPolygon(poly);
        setForm(p => ({
          ...p,
          gps_latitude: String(centroid.lat),
          gps_longitude: String(centroid.lng),
          land_area_hectares: areaHa > 0 ? String(areaHa) : p.land_area_hectares,
        }));
      }
      return;
    }
    setWalkPoints([]);
    setWalking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      pos => {
        const pt = [
          Math.round(pos.coords.longitude * 1e6) / 1e6,
          Math.round(pos.coords.latitude * 1e6) / 1e6,
        ];
        setWalkPoints(prev => {
          const last = prev[prev.length - 1];
          if (last && last[0] === pt[0] && last[1] === pt[1]) return prev;
          return [...prev, pt];
        });
      },
      err => { setError(`Walk GPS error: ${err.message}`); setWalking(false); },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );
  }

  useEffect(() => {
    if (!token) { setError('Invalid link — no token provided.'); setLoading(false); return; }
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supplier-portal?token=${token}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        setCtx(data);
        if (data.already_submitted) setSubmitted(true);
      })
      .catch(() => setError('Failed to load portal. Please check your link and try again.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      if (ctx?.allowed_fields.includes('gps_latitude')       && form.gps_latitude)       payload.gps_latitude = parseFloat(form.gps_latitude);
      if (ctx?.allowed_fields.includes('gps_longitude')      && form.gps_longitude)      payload.gps_longitude = parseFloat(form.gps_longitude);
      if (ctx?.allowed_fields.includes('land_area_hectares') && form.land_area_hectares) payload.land_area_hectares = parseFloat(form.land_area_hectares);
      if (ctx?.allowed_fields.includes('certification')      && form.certification)      payload.certification = form.certification;
      if (ctx?.allowed_fields.includes('notes')              && form.notes)              payload.notes = form.notes;
      if (polygon) {
        payload.geometry_geojson = polygon;
        payload.geometry_type = 'Polygon';
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/supplier-portal?token=${token}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      playScanComplete();
      setSubmitted(true);
    } catch (err: unknown) {
      playErrorThud();
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally { setSaving(false); }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none',
    fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#16a34a'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 };

  if (loading) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#16a34a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{ minHeight: '100dvh', background: '#f8faff', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* Header */}
      <div style={{ width: '100%', maxWidth: 460, marginBottom: 24, textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
          {(['en', 'hi', 'kn', 'ml', 'ta'] as PortalLang[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => { setLang(l); playTap(); }}
              style={{
                padding: '4px 10px', borderRadius: 99, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                border: lang === l ? '1px solid #14532d' : '1px solid #cbd5e1',
                background: lang === l ? '#14532d' : '#fff',
                color: lang === l ? '#fff' : '#475569',
              }}
            >
              {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : l === 'kn' ? 'ಕನ್ನಡ' : l === 'ml' ? 'മലയാളം' : 'தமிழ்'}
            </button>
          ))}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#14532d', padding: '7px 18px', borderRadius: 100, marginBottom: 14 }}>
          <Check size={14} weight="bold" color="#4ade80" />
          <span style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>NatureXpress EUDR</span>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', letterSpacing: '-0.02em' }}>{t.title}</h1>
        <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 6px' }}>{t.subtitle}</p>
        <p style={{ fontSize: 11, color: '#15803d', fontWeight: 600, margin: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}><LockKey size={13} weight="duotone" /> {t.privacy}</p>
      </div>

      <div style={{ width: '100%', maxWidth: 460 }}>
        <CelebrateBurst active={submitted} />

        {/* Error state */}
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 16, padding: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>⚠️</div>
            <p style={{ fontSize: 14, fontWeight: 600, color: '#b91c1c', margin: '0 0 6px' }}>{error}</p>
            <p style={{ fontSize: 12, color: '#ef4444', margin: 0 }}>Please contact your exporter for assistance.</p>
          </div>
        )}

        {/* Success state */}
        {submitted && !error && (
          <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: 16, padding: 30, textAlign: 'center', boxShadow: '0 4px 24px rgba(22,163,74,0.1)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', fontSize: 28 }}>✅</div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#14532d', margin: '0 0 8px', letterSpacing: '-0.01em' }}>Data submitted successfully</h2>
            <p style={{ fontSize: 13, color: '#15803d', lineHeight: 1.6, margin: '0 0 18px' }}>
              Thank you! Your farm boundary has been received by NatureXpress. Your exporter has been notified.
            </p>
            <div style={{ background: '#fff', border: '1px solid #bbf7d0', borderRadius: 12, padding: 14, textAlign: 'left', marginBottom: 16 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#14532d', margin: '0 0 6px' }}>What you get from your verified record:</p>
              <ul style={{ fontSize: 12, color: '#334155', margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
                <li><strong>Deforestation-Free Plot Certificate</strong> for export-grade pricing</li>
                <li><strong>Digital Farm Khata</strong> to track harvests, weights &amp; payments</li>
                <li><strong>Bankable Income Dossier</strong> for KCC / agri-loans &amp; crop insurance</li>
              </ul>
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Namaste! I just submitted my farm details (${ctx?.farmer_name || 'Farmer'}, ${ctx?.village || ''}) on NatureXpress. Please send my Kisan Digital Passport & Plot Certificate link.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#0f4c3a', color: '#fff', padding: '10px 18px', borderRadius: 10, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}
            >
              Request My Kisan Card on WhatsApp ↗
            </a>
          </div>
        )}

        {/* Form */}
        {ctx && !submitted && !error && (
          <div style={{ background: '#fff', borderRadius: 18, border: '1px solid #e2e8f0', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', overflow: 'hidden' }}>

            {/* Farmer info */}
            <div style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', padding: '16px 22px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.09em', margin: '0 0 8px' }}>Farmer details</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>{ctx.farmer_name ?? 'Your farm'}</p>
              {(ctx.village || ctx.district) && (
                <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 3px' }}>
                  {[ctx.village, ctx.district, ctx.state].filter(Boolean).join(', ')}
                </p>
              )}
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>
                Link expires {new Date(ctx.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '22px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.09em', margin: '0 0 16px' }}>Please fill in your farm data</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

                {ctx.allowed_fields.includes('gps_latitude') && (
                  <div>
                    <p style={{ ...lbl }}>GPS Coordinates <span style={{ color: '#ef4444' }}>*</span></p>
                    <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '14px 16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                        <div>
                          <label style={{ ...lbl, color: '#166534', fontSize: 11 }}>Latitude</label>
                          <input required style={{ ...inp, fontFamily: 'monospace', borderColor: '#86efac', background: '#fff' }}
                            type="number" step="any" placeholder="12.4244"
                            value={form.gps_latitude} onChange={e => setForm(p => ({ ...p, gps_latitude: e.target.value }))}
                            onFocus={focusIn} onBlur={focusOut} />
                        </div>
                        <div>
                          <label style={{ ...lbl, color: '#166534', fontSize: 11 }}>Longitude</label>
                          <input required style={{ ...inp, fontFamily: 'monospace', borderColor: '#86efac', background: '#fff' }}
                            type="number" step="any" placeholder="75.7382"
                            value={form.gps_longitude} onChange={e => setForm(p => ({ ...p, gps_longitude: e.target.value }))}
                            onFocus={focusIn} onBlur={focusOut} />
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={locating}
                          onClick={() => {
                            if (!navigator.geolocation) { setError('GPS not supported on this device'); return; }
                            setLocating(true);
                            navigator.geolocation.getCurrentPosition(
                              pos => {
                                setForm(p => ({
                                  ...p,
                                  gps_latitude: pos.coords.latitude.toFixed(6),
                                  gps_longitude: pos.coords.longitude.toFixed(6),
                                }));
                                setLocating(false);
                              },
                              err => { setError(`GPS error: ${err.message}`); setLocating(false); },
                              { enableHighAccuracy: true, timeout: 12000 }
                            );
                          }}
                          style={{ padding: '7px 12px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontSize: 12, fontWeight: 700, cursor: locating ? 'wait' : 'pointer' }}
                        >
                          {locating ? 'Getting GPS…' : '📍 Use My Current GPS'}
                        </button>
                        <button
                          type="button"
                          onClick={toggleWalkBoundary}
                          style={{
                            padding: '7px 12px', borderRadius: 8,
                            border: walking ? '1px solid #dc2626' : '1px solid #0284c7',
                            background: walking ? '#fef2f2' : '#f0f9ff',
                            color: walking ? '#b91c1c' : '#0369a1',
                            fontSize: 12, fontWeight: 700, cursor: 'pointer',
                          }}
                        >
                          {walking ? `⏹ Finish Walk (${walkPoints.length} pts)` : '🚶 Walk Boundary (Offline GPS)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPolyDrawer(s => !s)}
                          style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #86efac', background: '#fff', color: '#15803d', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                        >
                          {showPolyDrawer ? 'Hide Boundary Map' : polygon ? '✓ Polygon Attached (Edit)' : '+ Draw Farm Boundary (>4 ha)'}
                        </button>
                      </div>
                      {showPolyDrawer && (
                        <div style={{ marginTop: 12 }}>
                          <PolygonDrawer
                            initialLat={parseFloat(form.gps_latitude) || 12.4244}
                            initialLng={parseFloat(form.gps_longitude) || 75.7382}
                            initialPolygon={polygon}
                            height={260}
                            onSave={(poly, centroid, areaHa) => {
                              setPolygon(poly);
                              setForm(p => ({
                                ...p,
                                gps_latitude: String(centroid.lat),
                                gps_longitude: String(centroid.lng),
                                land_area_hectares: areaHa > 0 ? String(areaHa) : p.land_area_hectares,
                              }));
                              setShowPolyDrawer(false);
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                  <div>
                    <label style={lbl}>{t.cultivatorLbl}</label>
                    <select
                      style={inp}
                      value={form.cultivator_type}
                      onChange={e => setForm(p => ({ ...p, cultivator_type: e.target.value }))}
                    >
                      <option value="owner">Registered Owner</option>
                      <option value="leased">Leased / Tenant Farmer</option>
                      <option value="sharecropper">Sharecropper</option>
                      <option value="ancestral">Ancestral / Family Land (RTC in elder name)</option>
                    </select>
                  </div>
                {form.cultivator_type !== 'owner' && (
                  <div>
                    <label style={lbl}>{t.landownerLbl}</label>
                    <input
                      style={inp}
                      placeholder="Name on RTC / Khasra / Patta"
                      value={form.landowner_name}
                      onChange={e => setForm(p => ({ ...p, landowner_name: e.target.value }))}
                      onFocus={focusIn}
                      onBlur={focusOut}
                    />
                  </div>
                )}

                {ctx.allowed_fields.includes('land_area_hectares') && (
                  <div>
                    <label style={lbl}>Land area (hectares)</label>
                    <input style={inp} type="number" step="0.1" placeholder="2.5"
                      value={form.land_area_hectares} onChange={e => setForm(p => ({ ...p, land_area_hectares: e.target.value }))}
                      onFocus={focusIn} onBlur={focusOut} />
                  </div>
                )}

                {ctx.allowed_fields.includes('certification') && (
                  <div>
                    <label style={lbl}>Certification (if any)</label>
                    <input style={inp} placeholder="e.g. Rainforest Alliance, Organic"
                      value={form.certification} onChange={e => setForm(p => ({ ...p, certification: e.target.value }))}
                      onFocus={focusIn} onBlur={focusOut} />
                  </div>
                )}

                {ctx.allowed_fields.includes('notes') && (
                  <div>
                    <label style={lbl}>Additional notes</label>
                    <textarea style={{ ...inp, resize: 'none', lineHeight: 1.5 } as React.CSSProperties}
                      rows={3} placeholder="Any additional information about your farm…"
                      value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                      onFocus={focusIn} onBlur={focusOut} />
                  </div>
                )}

                {error && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>{error}</div>
                )}

                <button type="submit" disabled={saving}
                  style={{ padding: '13px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#14532d,#16a34a)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving ? 'none' : '0 4px 16px rgba(22,163,74,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s', marginTop: 4 }}>
                  {saving
                    ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Submitting…</>
                    : 'Submit farm data →'}
                </button>

                <p style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', margin: 0 }}>
                  Your data is securely stored and used only for EUDR compliance purposes.
                </p>
              </div>
            </form>
          </div>
        )}
      </div>

      <p style={{ marginTop: 32, fontSize: 12, color: '#94a3b8' }}>
        Powered by <strong style={{ color: '#64748b' }}>NatureXpress EUDR</strong> · EU Reg. 2023/1115
      </p>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}

export default function SupplierPortalPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
        <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#16a34a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
        <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <SupplierPortalContent />
    </Suspense>
  );
}
