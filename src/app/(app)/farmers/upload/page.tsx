'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const IcoUpload   = () => <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoFile     = () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const IcoFarmer   = () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="7" r="3"/><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"/><path d="M17 9l2 1.5M7 9l-2 1.5"/></svg>;
const IcoSat      = () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>;
const IcoCheck    = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoArrow    = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>;
const IcoBack     = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoMap      = () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>;

const STEPS = [
  { icon: <IcoFile />,   title: 'Prepare Excel file',  desc: 'Download our template or use your own .xlsx file with farmer GPS data.' },
  { icon: <IcoUpload />, title: 'Upload & map columns', desc: 'Drag & drop the file. Our smart mapper auto-detects column names.' },
  { icon: <IcoSat />,    title: 'Satellite verification', desc: 'Each farmer plot is cross-checked with Sentinel Hub satellite imagery.' },
  { icon: <IcoCheck />,  title: 'EUDR compliant',       desc: 'Get a full compliance report ready for the EU deforestation regulation.' },
];

const REQUIRED_COLS = [
  { label: 'Farmer Name', required: true  },
  { label: 'GPS Latitude', required: false },
  { label: 'GPS Longitude', required: false },
  { label: 'Land Area (ha)', required: false },
  { label: 'Village', required: false },
  { label: 'District', required: false },
  { label: 'State', required: false },
  { label: 'Crop Type', required: false },
  { label: 'Certification', required: false },
];

export default function UploadFarmersPage() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [stats, setStats] = useState({ total: 0, compliant: 0, pending: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setStatsLoading(true);
      const { data } = await supabase
        .from('shipment_farmers')
        .select('satellite_status')
        .eq('user_id', user.id)
        .is('deleted_at', null);
      if (data) {
        setStats({
          total:     data.length,
          compliant: data.filter(f => f.satellite_status === 'compliant').length,
          pending:   data.filter(f => f.satellite_status === 'pending').length,
        });
      }
      setStatsLoading(false);
    })();
  }, [user?.id]);

  if (loading || !user) return null;

  return (
    <div id="nx-upload-page" style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 960, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={() => router.push('/farmers')}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
              <IcoBack /> Farmers
            </button>
            <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
            <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Upload Farmers</h1>
          </div>
          <button onClick={() => router.push('/farmers')}
            style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 9, fontSize: 12, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
            <IcoMap /> <span id="nx-up-view-label">View Map</span>
          </button>
        </div>
      </div>

      <div id="nx-upload-body" style={{ maxWidth: 960, margin: '0 auto', padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ── Hero CTA ────────────────────────────────────────────────────────── */}
        <div id="nx-upload-hero" style={{
          background: 'linear-gradient(135deg, #0d1f4e 0%, #162d75 55%, #1a56db 100%)',
          borderRadius: 20, padding: '36px 40px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24,
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Background grid decoration */}
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: -60, top: -60, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle,rgba(96,165,250,0.2) 0%,transparent 65%)', pointerEvents: 'none' }} />

          <div style={{ position: 'relative', flex: 1 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 100, padding: '5px 14px', marginBottom: 16 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', animation: 'nx-pulse 2s ease infinite' }} />
              <span style={{ fontSize: 10, fontWeight: 700, color: '#86efac', letterSpacing: '0.07em', textTransform: 'uppercase' }}>EUDR Satellite Verification Active</span>
            </div>
            <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 26, fontWeight: 800, color: '#fff', lineHeight: 1.2, letterSpacing: '-0.03em', margin: '0 0 10px' }}>
              Import your farmers with<br />GPS farm plot data
            </h2>
            <p style={{ fontSize: 14, color: '#bfdbfe', margin: '0 0 28px', lineHeight: 1.6 }}>
              Upload an Excel file with farmer names, GPS coordinates, and land area. We'll automatically verify each plot against deforestation satellite imagery.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                onClick={() => router.push('/shipments/import')}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '13px 24px', background: 'linear-gradient(135deg,#fff,#f0f9ff)', color: '#1a56db', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 20px rgba(0,0,0,0.2)', letterSpacing: '-0.01em' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 24px rgba(0,0,0,0.25)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.2)'; }}>
                <IcoUpload /> Upload Excel File
              </button>
              <button
                onClick={() => router.push('/farmers')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '13px 20px', background: 'rgba(255,255,255,0.1)', color: '#bfdbfe', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 12, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}>
                <IcoFarmer /> View Farmers
              </button>
            </div>
          </div>

          {/* Right stat panel */}
          <div id="nx-hero-stats" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 12, flexShrink: 0 }}>
            {[
              { label: 'Total Farmers', val: statsLoading ? '…' : stats.total, color: '#bfdbfe' },
              { label: 'Compliant',     val: statsLoading ? '…' : stats.compliant, color: '#86efac' },
              { label: 'Scanning',      val: statsLoading ? '…' : stats.pending, color: '#fcd34d' },
            ].map(s => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '12px 20px', minWidth: 130, textAlign: 'center' }}>
                <p style={{ fontSize: 26, fontWeight: 800, color: '#fff', margin: 0, letterSpacing: '-0.02em' }}>{s.val}</p>
                <p style={{ fontSize: 11, color: s.color, margin: '2px 0 0', fontWeight: 600 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── How it works ─────────────────────────────────────────────────────── */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 14px' }}>How it works</p>
          <div id="nx-steps-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
            {STEPS.map((step, i) => (
              <div key={i} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 16px', position: 'relative' }}>
                <div style={{ width: 38, height: 38, borderRadius: 11, background: 'linear-gradient(135deg,#eff6ff,#dbeafe)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a56db', marginBottom: 12 }}>
                  {step.icon}
                </div>
                <div style={{ position: 'absolute', top: 14, right: 14, width: 22, height: 22, borderRadius: '50%', background: i === 3 ? 'linear-gradient(135deg,#22c55e,#16a34a)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: i === 3 ? '#fff' : '#94a3b8' }}>
                  {i === 3 ? <IcoCheck /> : i + 1}
                </div>
                <p style={{ margin: '0 0 5px', fontSize: 12, fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>{step.title}</p>
                <p style={{ margin: 0, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Two-column: columns guide + quick upload ───────────────────────── */}
        <div id="nx-upload-two-col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

          {/* Excel column reference */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '22px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
                <IcoFile />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Expected Excel columns</p>
                <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Auto-detected (case-insensitive)</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {REQUIRED_COLS.map(c => (
                <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 11px', background: c.required ? '#eff6ff' : '#f8faff', borderRadius: 9, border: `1px solid ${c.required ? '#bfdbfe' : '#f1f5f9'}` }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: c.required ? '#1a56db' : '#94a3b8', flexShrink: 0 }} />
                  <span style={{ fontSize: 12, fontWeight: c.required ? 700 : 400, color: c.required ? '#1a56db' : '#374151' }}>
                    {c.label}{c.required && ' *'}
                  </span>
                  {c.required && <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, background: '#dbeafe', color: '#1d4ed8', padding: '1px 6px', borderRadius: 5 }}>Required</span>}
                </div>
              ))}
            </div>
            <p style={{ margin: '12px 0 0', fontSize: 11, color: '#94a3b8' }}>* Required field. All others are optional but improve satellite verification accuracy.</p>
          </div>

          {/* Quick upload card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* Big CTA card */}
            <button
              onClick={() => router.push('/shipments/import')}
              style={{ flex: 1, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', border: 'none', borderRadius: 16, padding: '28px 24px', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', transition: 'all 0.18s', boxShadow: '0 4px 20px rgba(26,86,219,0.3)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 28px rgba(26,86,219,0.4)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(26,86,219,0.3)'; }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', marginBottom: 14 }}>
                <IcoUpload />
              </div>
              <p style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>Import from Excel</p>
              <p style={{ margin: '0 0 18px', fontSize: 13, color: '#bfdbfe', lineHeight: 1.5 }}>
                Upload a .xlsx file with bulk farmer data. Column mapping is automatic.
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 9, padding: '7px 14px', fontSize: 13, fontWeight: 700, color: '#fff' }}>
                Start Import <IcoArrow />
              </div>
            </button>

            {/* View map card */}
            <button
              onClick={() => router.push('/farmers')}
              style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 20px', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 14, transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f8faff'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#bfdbfe'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '#fff'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1a56db', flexShrink: 0 }}>
                <IcoMap />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: '0 0 2px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>View Farm Map</p>
                <p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>
                  {statsLoading ? 'Loading…' : `${stats.total} farmers on interactive map`}
                </p>
              </div>
              <div style={{ color: '#94a3b8', flexShrink: 0 }}><IcoArrow /></div>
            </button>
          </div>
        </div>

        {/* ── Tips banner ──────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '18px 24px' }}>
          <p style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>Tips for best results</p>
          <div id="nx-tips-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
            {[
              { tip: 'GPS coordinates', detail: 'Include GPS latitude/longitude for satellite deforestation checks. Without them, plots cannot be verified.' },
              { tip: 'Template format', detail: 'Download our template to ensure column names match exactly. Smart mapping handles common variations.' },
              { tip: 'Batch size', detail: 'Import bulk farmers at once. Your maximum batch size and total farmers depend on your current plan limits.' },
            ].map((t, i) => (
              <div key={i} style={{ display: 'flex', gap: 10 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(26,86,219,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <div>
                  <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{t.tip}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{t.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      <style>{`
        @keyframes nx-spin  { to { transform: rotate(360deg); } }
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        * { box-sizing: border-box; }

        /* ≤1023px: tablet / no sidebar */
        @media (max-width: 1023px) {
          #nx-steps-grid { grid-template-columns: repeat(2,1fr) !important; }
          #nx-hero-stats { display: none !important; }
          #nx-upload-hero { padding: 28px 24px !important; }
        }

        /* ≤767px: tablet portrait */
        @media (max-width: 767px) {
          #nx-upload-body { padding: 16px 14px !important; gap: 16px !important; }
          #nx-upload-two-col { grid-template-columns: 1fr !important; }
          #nx-tips-grid { grid-template-columns: 1fr !important; }
          #nx-steps-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-upload-hero h2 { font-size: 20px !important; }
          #nx-up-view-label  { display: none !important; }
        }

        /* ≤479px: small phone */
        @media (max-width: 479px) {
          #nx-steps-grid    { grid-template-columns: 1fr !important; }
          #nx-upload-hero   { padding: 22px 16px !important; border-radius: 14px !important; }
          #nx-upload-hero h2{ font-size: 18px !important; }
          #nx-upload-body   { padding: 12px !important; }
        }
      `}</style>
    </div>
  );
}
