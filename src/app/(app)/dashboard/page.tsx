'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Shipment } from '@/types';
import OnboardingWizard from '@/components/OnboardingWizard';
import AnimatedNumber from '@/components/AnimatedNumber';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

interface Stats {
  totalShipments: number; totalFarmers: number; compliantFarmers: number;
  pendingFarmers: number; riskFarmers: number; failedFarmers: number;
  totalDDS: number; totalLandHa: number;
}

// ─── Icon components (named color props — avoids TS errors) ──────────────────
const CheckIcon = ({ color = '#fff' }: { color?: string }) => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
);
const ShipIcon = ({ color = '#1a56db' }: { color?: string }) => (
  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20M6 20l1-8h10l1 8M8 12V7h8v5M12 7V4M10 4h4" /></svg>
);
const LeafIcon = ({ color = '#059669' }: { color?: string }) => (
  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg>
);
const GlobeIcon = ({ color = '#7c3aed' }: { color?: string }) => (
  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
);
const TrendIcon = ({ color = '#16a34a' }: { color?: string }) => (
  <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>
);
const ArrowIcon = ({ color = '#94a3b8' }: { color?: string }) => (
  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
);
const PlusIcon = () => (
  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);
const RefreshIcon = () => (
  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
);
const ClockIcon = () => (
  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
);
const WarnIcon = () => (
  <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
);
const UploadFarmersIcon = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>;
const GenerateDDSIcon = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>;
const SatCheckIcon = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></svg>;
const SupplierIcon = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
const UpgradeIcon = () => <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="18 15 12 9 6 15" /></svg>;
const SettingsIcon = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>;
const LogoutIcon = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>;

// ─── Donut Chart ──────────────────────────────────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: { compliant: number; risk: number; pending: number; failed: number; total: number }) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 38;
  const scoreColor = score === 100 ? '#16a34a' : score >= 80 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626';
  if (total === 0) return (
    <div style={{ width: 120, height: 120, borderRadius: '50%', background: '#f8fafc', border: '2px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: 24 }}>🛰️</span>
      <span style={{ fontSize: 9, color: '#94a3b8', marginTop: 4, fontWeight: 500 }}>No data yet</span>
    </div>
  );
  const segs = [{ val: compliant, color: '#22c55e' }, { val: risk, color: '#f97316' }, { val: pending, color: '#cbd5e1' }, { val: failed, color: '#ef4444' }];
  let off = 0;
  return (
    <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
      <svg width="120" height="120" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="38" fill="none" stroke="#f1f5f9" strokeWidth="11" />
        {segs.map((s, i) => { const len = (s.val / total) * circ; const el = <circle key={i} cx="50" cy="50" r="38" fill="none" stroke={s.color} strokeWidth="11" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-off} strokeLinecap="butt" />; off += len; return el; })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 19, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 8, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>verified</span>
      </div>
    </div>
  );
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.some(v => v > 0)) return (
    <div style={{ height: 36, display: 'flex', alignItems: 'center', marginTop: 4 }}>
      <svg width="100%" height="2"><line x1="0" y1="1" x2="100%" y2="1" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="4 3" /></svg>
    </div>
  );
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${32 - (v / max) * 26}`).join(' ');
  const id = `sp${color.replace('#', '')}`;
  return (
    <svg width="100%" height="36" viewBox="0 0 100 36" preserveAspectRatio="none" style={{ display: 'block', marginTop: 4 }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.2" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polyline points={`0,36 ${pts} 100,36`} fill={`url(#${id})`} stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const [hov, setHov] = useState<number | null>(null);
  const max = Math.max(...data.map(d => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return (
    <div style={{ height: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end' }}>{[12, 20, 8, 26, 14, 18].map((h, i) => <div key={i} style={{ width: 14, height: h, borderRadius: '3px 3px 0 0', background: '#f1f5f9' }} />)}</div>
      <span style={{ fontSize: 11, color: '#94a3b8' }}>No shipments yet</span>
    </div>
  );
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80, padding: '0 2px' }}>
      {data.map((d, i) => {
        const h = Math.max((d.value / max) * 62, d.value > 0 ? 8 : 2);
        const isHov = hov === i;
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end', position: 'relative', cursor: 'default' }}
            onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            {isHov && d.value > 0 && <div style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: 4, background: '#0f172a', color: '#fff', fontSize: 10, fontWeight: 600, padding: '3px 7px', borderRadius: 6, whiteSpace: 'nowrap', zIndex: 10 }}>{d.value} shipment{d.value !== 1 ? 's' : ''}</div>}
            <div style={{ width: '100%', borderRadius: '4px 4px 0 0', background: d.value > 0 ? (isHov ? 'linear-gradient(180deg,#1e40af,#1a56db)' : 'linear-gradient(180deg,#1a56db,#60a5fa)') : '#f1f5f9', height: `${h}px`, transition: 'all 0.15s' }} />
            <span style={{ fontSize: 9, color: isHov ? '#1a56db' : '#94a3b8', fontWeight: isHov ? 700 : 400 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

const Skel = ({ h = 14, w = '100%', r = 6 }: { h?: number; w?: string | number; r?: number }) => (
  <div style={{ height: h, width: w, borderRadius: r, background: 'linear-gradient(90deg,#f1f5f9 25%,#e8edf5 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

const Pill = ({ s }: { s: string }) => {
  const M: Record<string, [string, string]> = { draft: ['#f1f5f9', '#475569'], processing: ['#dbeafe', '#1d4ed8'], completed: ['#dcfce7', '#15803d'], paid: ['#ede9fe', '#7c3aed'] };
  const [bg, col] = M[s] ?? M.draft;
  return <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: bg, color: col, letterSpacing: '0.03em', whiteSpace: 'nowrap', textTransform: 'capitalize' }}>{s}</span>;
};

// ─── User Menu ────────────────────────────────────────────────────────────────
function UserMenu({ companyName, email, plan, planBg, planFg, onLogout, router }: { companyName: string; email: string; plan: string; planBg: string; planFg: string; onLogout?: () => void; router: ReturnType<typeof useRouter> }) {
  const [open, setOpen] = useState(false);
  const initial = (companyName || email || 'U')[0].toUpperCase();
  const showUpgrade = plan === 'Free' || plan === 'Basic';
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 10px', border: '1.5px solid #e2e8f0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontFamily: 'inherit', transition: 'border-color 0.15s' }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#bfdbfe'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; }}>
        <div style={{ width: 26, height: 26, borderRadius: 7, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, fontWeight: 700 }}>{initial}</div>
        <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}>
          <p id="nx-user-company-name" style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#0f172a', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2 }}>{companyName || 'My Company'}</p>
          <span style={{ fontSize: 9, fontWeight: 700, background: planBg, color: planFg, padding: '2px 6px', borderRadius: 5, lineHeight: 1, letterSpacing: '0.02em' }}>{plan}</span>
        </div>
        <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', width: 210, background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 13, boxShadow: '0 8px 30px rgba(15,23,42,0.12)', zIndex: 50, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', borderBottom: '1px solid #f1f5f9', background: '#f8faff' }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', margin: '0 0 1px' }}>{companyName || 'My Company'}</p>
              <p style={{ fontSize: 10, color: '#94a3b8', margin: 0 }}>{email}</p>
            </div>
            <div style={{ padding: '5px' }}>
              {showUpgrade && (
                <button onClick={() => { setOpen(false); router.push('/plans'); }}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 700, marginBottom: 3, fontFamily: 'inherit' }}>
                  <UpgradeIcon /> Upgrade to Pro →
                </button>
              )}
              <button onClick={() => { setOpen(false); router.push('/settings'); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 11px', borderRadius: 7, border: 'none', background: 'none', color: '#374151', cursor: 'pointer', fontSize: 12, fontWeight: 500, textAlign: 'left', fontFamily: 'inherit' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f8faff'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
                <SettingsIcon /> Settings
              </button>
              <div style={{ height: 1, background: '#f1f5f9', margin: '3px 0' }} />
              <button onClick={() => { setOpen(false); if (onLogout) onLogout(); else router.push('/'); }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 11px', borderRadius: 7, border: 'none', background: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12, fontWeight: 600, textAlign: 'left', fontFamily: 'inherit' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#fef2f2'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
                <LogoutIcon /> Sign out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments, logout } = useApp();
  const [stats, setStats] = useState<Stats>({ totalShipments: 0, totalFarmers: 0, compliantFarmers: 0, pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0, totalDDS: 0, totalLandHa: 0 });
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthly, setMonthly] = useState<{ label: string; value: number }[]>([]);
  const [busy, setBusy] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [lim, setLim] = useState({ ms: 3, mf: 50, msat: 10, mdds: 3 });

  const load = useCallback(async () => {
    if (!user?.id) return;
    setBusy(true);
    try {
      const [fRes, dRes, sRes, allS, limRes] = await Promise.all([
        supabase.from('shipment_farmers').select('satellite_status,land_area_hectares').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments').select('*').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }).limit(6),
        supabase.from('shipments').select('created_at').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('plan_limits').select('max_shipments,max_farmers_total,max_satellite_checks,max_dds').eq('plan', user.plan ?? 'Free').single(),
      ]);
      const f = fRes.data ?? [];
      setStats({
        totalShipments: shipments.length,
        totalFarmers: f.length,
        compliantFarmers: f.filter(x => x.satellite_status === 'compliant').length,
        pendingFarmers: f.filter(x => x.satellite_status === 'pending').length,
        riskFarmers: f.filter(x => x.satellite_status === 'risk').length,
        failedFarmers: f.filter(x => x.satellite_status === 'failed').length,
        totalDDS: dRes.count ?? 0,
        totalLandHa: Math.round(f.reduce((s, x) => s + (Number(x.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecent((sRes.data ?? []) as Shipment[]);
      const trend = Array(7).fill(0);
      const now = Date.now();
      (allS.data ?? []).forEach(s => { const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000); if (d < 7) trend[6 - d]++; });
      setWeekTrend(trend);
      const ML = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const cm = new Date().getMonth();
      const m: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) m[ML[(cm - i + 12) % 12]] = 0;
      (allS.data ?? []).forEach(s => { const d = new Date(s.created_at); const diff = (new Date().getFullYear() - d.getFullYear()) * 12 + new Date().getMonth() - d.getMonth(); if (diff >= 0 && diff < 6) { const lbl = ML[d.getMonth()]; if (lbl in m) m[lbl]++; } });
      setMonthly(Object.entries(m).map(([label, value]) => ({ label, value })));
      if (limRes.data) {
        setLim({ ms: limRes.data.max_shipments, mf: limRes.data.max_farmers_total, msat: limRes.data.max_satellite_checks, mdds: limRes.data.max_dds });
      }
      setLastRefresh(new Date());
    } catch (e) { console.error(e); }
    finally { setBusy(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);
  useEffect(() => { load(); }, [load]);

  const compliancePct = useMemo(() => stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0, [stats.totalFarmers, stats.compliantFarmers]);
  const daysToDeadline = useMemo(() => Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000), []);
  const deadlinePassed = daysToDeadline <= 0;
  const eudrActive = deadlinePassed;
  const urgent = !deadlinePassed && daysToDeadline < 90;
  const needsAction = useMemo(() => recent.filter(s => s.status === 'draft').length, [recent]);
  const isZeroState = !busy && stats.totalFarmers === 0 && stats.totalShipments === 0;

  useEffect(() => {
    if (!loading && user && isZeroState && !busy && !localStorage.getItem('nx_tour_done')) {
      const driverObj = driver({
        showProgress: true,
        steps: [
          { element: '#nx-dashboard-header', popover: { title: 'Welcome to NatureXpress!', description: 'Let’s get your coffee exports EUDR compliant.', side: 'bottom', align: 'start' } },
          { element: '#nx-upload-btn', popover: { title: '1. Upload Farmers', description: 'Start by uploading your farmer list and their GPS polygons using our CSV template.', side: 'bottom', align: 'end' } },
          { element: '#nx-tour-supplier-btn', popover: { title: 'Invite Field Staff', description: 'Need your local team to collect GPS data? Invite them to the Supplier Portal.', side: 'right', align: 'start' } },
          { element: '#nx-tour-demo-vid', popover: { title: 'Watch the Demo', description: 'See how you can generate your first TRACES NT statement in under 60 seconds.', side: 'top', align: 'start' } },
        ],
        onDestroyStarted: () => {
          localStorage.setItem('nx_tour_done', 'true');
          driverObj.destroy();
        }
      });
      setTimeout(() => driverObj.drive(), 500);
    }
  }, [loading, user, isZeroState, busy]);

  if (!loading && user && user.onboarded === false) return <OnboardingWizard />;
  if (loading || !user) return (
    <div style={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', background: '#f0f4ff', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading dashboard…</p>
      </div>
    </div>
  );

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 4px 14px rgba(15,23,42,0.03)', transition: 'all 0.3s ease' };
  const planBadge: Record<string, [string, string]> = { Free: ['#f1f5f9', '#64748b'], Basic: ['#dbeafe', '#1d4ed8'], Pro: ['#ede9fe', '#7c3aed'], Enterprise: ['#fef3c7', '#b45309'] };
  const [planBg, planFg] = planBadge[user.plan] ?? planBadge.Free;
  const plan = user.plan ?? 'Free';

  const satChecksUsed = stats.compliantFarmers + stats.riskFarmers + stats.failedFarmers;

  const animBase = { opacity: 0, animation: 'nx-fade-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards' };

  return (
    <div style={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', background: '#f8fafc', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ══ TOPBAR ══════════════════════════════════════════════════ */}
      <header id="nx-dashboard-header" style={{ ...animBase, height: 60, background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 2px 10px rgba(15,23,42,0.02)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 id="nx-db-title" style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>Dashboard</h1>
              <span style={{ fontSize: 9, fontWeight: 700, background: planBg, color: planFg, padding: '2px 6px', borderRadius: 5, lineHeight: 1, letterSpacing: '0.02em' }}>{plan}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{user.companyName}</p>
              {lastRefresh && <><ClockIcon /><span style={{ fontSize: 10, color: '#94a3b8' }}>{lastRefresh.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></>}
            </div>
          </div>
        </div>
        <div id="nx-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button id="nx-refresh-btn" onClick={load} disabled={busy}
            style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 8, padding: '7px 12px', fontSize: 12, color: '#64748b', cursor: busy ? 'not-allowed' : 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
            <RefreshIcon /><span className="nx-btn-label">Refresh</span>
          </button>
          <button id="nx-upload-btn" onClick={() => router.push('/farmers/upload')}
            style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 2px 10px rgba(26,86,219,0.28)', fontFamily: 'inherit' }}>
            <PlusIcon /><span className="nx-btn-label">Upload Farmers</span>
          </button>
          <UserMenu companyName={user.companyName} email={user.email} plan={plan} planBg={planBg} planFg={planFg} onLogout={logout} router={router} />
        </div>
      </header>

      <div id="nx-main-pad" style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {isZeroState ? (
          <div style={{ ...animBase, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', borderRadius: 16, border: '1px solid #e4eaf4', padding: '60px 20px', textAlign: 'center', minHeight: '60vh', boxShadow: '0 4px 14px rgba(15,23,42,0.03)' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            </div>
            <h2 style={{ margin: '0 0 10px', fontSize: 24, fontWeight: 800, color: '#0f172a' }}>Welcome to NatureXpress!</h2>
            <p style={{ margin: '0 0 30px', fontSize: 14, color: '#64748b', maxWidth: 460, lineHeight: 1.6 }}>To start generating your EUDR-compliant Due Diligence Statements, upload your first list of farmers and their GPS polygons.</p>
            
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button onClick={() => router.push('/farmers/upload')} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 24px', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(26,86,219,0.3)', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit' }}>
                <PlusIcon /> Upload your first CSV
              </button>
              <button id="nx-tour-demo-vid" onClick={() => window.open('https://youtube.com', '_blank')} style={{ background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit' }}>
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                Watch 1-minute Demo
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ══ 1. HERO BANNER ════════════════════════════════════════ */}
        <div style={{ ...animBase, animationDelay: '0.05s', background: 'linear-gradient(110deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)', borderRadius: 16, padding: '24px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', boxShadow: '0 8px 32px rgba(29,78,216,0.18)', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: 260, top: -50, width: 160, height: 160, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.05)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', right: 210, top: -80, width: 240, height: 240, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.04)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <p style={{ margin: '0 0 3px', fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
              {compliancePct === 100 && stats.totalFarmers > 0 ? '✓ Fully Compliant' : needsAction > 0 ? `${needsAction} shipment${needsAction > 1 ? 's' : ''} need DDS filing` : 'Welcome'}
            </p>
            <h2 id="nx-hero-h" style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
              {compliancePct === 100 && stats.totalFarmers > 0 ? 'Ready for EU filing' : stats.totalFarmers === 0 ? 'Add farmers to begin compliance tracking' : `${stats.compliantFarmers} of ${stats.totalFarmers} farmers satellite-verified`}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#93c5fd' }}>
              {eudrActive ? 'EUDR enforcement is now active — all EU shipments require a valid DDS' : urgent ? `⚠️ ${daysToDeadline} days to enforcement — act now` : `EUDR enforcement: Dec 30, 2025 · ${daysToDeadline} days remaining`}
            </p>
          </div>
          <div id="nx-hero-tiles" style={{ display: 'flex', gap: 10, position: 'relative', flexShrink: 0 }}>
            {[
              { label: 'EUDR Status', val: eudrActive ? 'Active' : `${daysToDeadline}d`, color: eudrActive ? '#4ade80' : urgent ? '#fbbf24' : '#4ade80', border: eudrActive ? 'rgba(74,222,128,0.4)' : urgent ? 'rgba(251,191,36,0.35)' : 'rgba(74,222,128,0.25)', sub: eudrActive ? 'Enforcement live' : 'to deadline' },
              { label: 'Compliance', val: `${compliancePct}%`, color: compliancePct === 100 ? '#4ade80' : compliancePct >= 70 ? '#fbbf24' : '#f87171', border: compliancePct === 100 ? 'rgba(74,222,128,0.3)' : 'rgba(255,255,255,0.15)', sub: `${stats.totalFarmers} farmers` },
            ].map(tile => (
              <div key={tile.label} style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${tile.border}`, borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 92, backdropFilter: 'blur(8px)' }}>
                <p style={{ margin: '0 0 2px', fontSize: 10, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{tile.label}</p>
                <p style={{ margin: '0 0 2px', fontSize: 22, fontWeight: 800, color: tile.color, lineHeight: 1 }}>{tile.val}</p>
                <p style={{ margin: 0, fontSize: 9, color: '#93c5fd' }}>{tile.sub}</p>
              </div>
            ))}
            <button onClick={() => router.push('/dds/new')}
              style={{ background: '#fff', color: '#1a56db', border: 'none', borderRadius: 10, padding: '0 20px', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 16px rgba(0,0,0,0.18)', minWidth: 110, transition: 'all 0.15s', fontFamily: 'inherit' }}
              onMouseEnter={e => { (e.currentTarget).style.background = '#eff6ff'; }}
              onMouseLeave={e => { (e.currentTarget).style.background = '#fff'; }}>
              Generate DDS
            </button>
          </div>
        </div>

        {/* ══ 2. WORKFLOW STEPPER ═══════════════════════════════════ */}
        <div style={{ ...C, ...animBase, animationDelay: '0.1s', padding: '22px 36px', overflowX: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', minWidth: 380 }}>
            {[
              { label: 'Farmers', sub: `${stats.totalFarmers} registered`, done: stats.totalFarmers > 0, href: '/farmers' },
              { label: 'Satellite', sub: `${stats.compliantFarmers} verified`, done: stats.compliantFarmers > 0, href: '/farmers' },
              { label: 'Shipments', sub: `${stats.totalShipments} active`, done: stats.totalShipments > 0, href: '/shipments/list' },
              { label: 'DDS Filed', sub: `${stats.totalDDS} submitted`, done: stats.totalDDS > 0, href: '/dds' },
            ].map((step, i, arr) => (
              <div key={step.label} style={{ display: 'flex', alignItems: 'center', flex: i < arr.length - 1 ? 1 : 'none' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, flexShrink: 0, cursor: 'pointer' }} onClick={() => router.push(step.href)}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: step.done ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : '#f8fafc', border: step.done ? 'none' : '2px solid #e4eaf4', color: step.done ? '#fff' : '#94a3b8', boxShadow: step.done ? '0 2px 10px rgba(26,86,219,0.28)' : 'none', transition: 'all 0.3s' }}>
                    {step.done ? <CheckIcon color="#fff" /> : <span style={{ fontSize: 12, fontWeight: 700 }}>{i + 1}</span>}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: step.done ? '#0f172a' : '#94a3b8' }}>{step.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: step.done ? '#1a56db' : '#cbd5e1', fontWeight: step.done ? 600 : 400 }}>{step.sub}</p>
                  </div>
                </div>
                {i < arr.length - 1 && <div style={{ flex: 1, height: 2, margin: '0 10px', marginBottom: 38, background: step.done ? 'linear-gradient(90deg,#3b82f6,#e4eaf4)' : '#e4eaf4', borderRadius: 1 }} />}
              </div>
            ))}
          </div>
        </div>

        {/* ══ 3. KPI CARDS ═════════════════════════════════════════ */}
        <div id="nx-kpi-grid" style={{ ...animBase, animationDelay: '0.15s', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[
            { label: 'Total Shipments', numVal: stats.totalShipments, sub: 'Active exports', IconEl: <ShipIcon />, accent: '#eff6ff', trend: weekTrend, trendColor: '#1a56db', href: '/shipments/list' },
            { label: 'Farmers', numVal: stats.totalFarmers, sub: `${stats.totalLandHa} ha land area`, IconEl: <LeafIcon />, accent: '#f0fdf4', trend: [], trendColor: '#16a34a', href: '/farmers' },
            { label: 'DDS Submitted', numVal: stats.totalDDS, sub: 'EU filings', IconEl: <GlobeIcon />, accent: '#faf5ff', trend: [], trendColor: '#7c3aed', href: '/dds' },
            { label: 'Compliance Rate', numVal: compliancePct, suffix: '%', noAnimate: stats.totalFarmers === 0, sub: stats.riskFarmers > 0 ? `${stats.riskFarmers} plots at risk` : '✓ All verified', IconEl: <TrendIcon color={compliancePct >= 80 ? '#16a34a' : '#dc2626'} />, accent: compliancePct >= 80 ? '#f0fdf4' : '#fef2f2', trend: [], trendColor: '#16a34a', href: undefined },
          ].map(card => (
            <div key={card.label}
              onClick={() => card.href && router.push(card.href)}
              style={{ ...C, padding: '20px', cursor: card.href ? 'pointer' : 'default', transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)' }}
              onMouseEnter={e => { if (card.href) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-4px)'; el.style.boxShadow = '0 12px 32px rgba(26,86,219,0.08)'; el.style.borderColor = '#bfdbfe'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = C.boxShadow as string; el.style.borderColor = '#e4eaf4'; }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ background: card.accent, borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.IconEl}</div>
                {card.href && <ArrowIcon color="#c7d7fd" />}
              </div>
              {busy
                ? <><Skel h={28} w="55%" r={6} /><div style={{ marginTop: 6 }}><Skel h={11} w="80%" r={4} /></div></>
                : <>
                  <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1, letterSpacing: '-0.02em' }}>
                    {card.noAnimate ? '—' : <AnimatedNumber value={card.numVal} suffix={card.suffix} />}
                  </p>
                  <p style={{ margin: '0 0 1px', fontSize: 12, fontWeight: 600, color: '#374151' }}>{card.label}</p>
                  <p style={{ margin: '0 0 8px', fontSize: 11, color: '#94a3b8' }}>{card.sub}</p>
                  {card.trend.length > 0 && <Sparkline values={card.trend} color={card.trendColor} />}
                </>
              }
            </div>
          ))}
        </div>

        {/* ══ 4. MIDDLE ROW ════════════════════════════════════════ */}
        <div id="nx-mid-row" style={{ ...animBase, animationDelay: '0.2s', display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 16 }}>
          {/* Donut */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite Verification</p>
              <span style={{ background: '#f0f4ff', color: '#1a56db', borderRadius: 8, padding: '2px 8px', fontSize: 10, fontWeight: 700 }}>{stats.totalFarmers} farms</span>
            </div>
            {busy ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Skel h={120} w={120} r={60} /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3, 4].map(i => <Skel key={i} h={12} r={4} />)}</div></div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <DonutChart compliant={stats.compliantFarmers} risk={stats.riskFarmers} pending={stats.pendingFarmers} failed={stats.failedFarmers} total={stats.totalFarmers} />
                <div style={{ flex: 1, minWidth: 80, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { l: 'Compliant', v: stats.compliantFarmers, dot: '#22c55e', bg: '#dcfce7', tc: '#15803d' },
                    { l: 'At risk', v: stats.riskFarmers, dot: '#f97316', bg: '#ffedd5', tc: '#9a3412' },
                    { l: 'Pending', v: stats.pendingFarmers, dot: '#94a3b8', bg: '#f1f5f9', tc: '#475569' },
                    { l: 'Failed', v: stats.failedFarmers, dot: '#ef4444', bg: '#fee2e2', tc: '#991b1b' },
                  ].map(r => (
                    <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: r.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: '#64748b' }}>{r.l}</span>
                      </div>
                      <span style={{ background: r.bg, color: r.tc, padding: '1px 7px', borderRadius: 8, fontSize: 11, fontWeight: 700 }}>{r.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Monthly bar chart */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Monthly Shipments</p>
              <span style={{ fontSize: 10, color: '#94a3b8' }}>6-month trend</span>
            </div>
            {busy ? <Skel h={80} r={8} /> : <BarChart data={monthly} />}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
              <div><p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{stats.totalShipments}</p><p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Total shipments</p></div>
              <div style={{ textAlign: 'right' }}><p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1a56db', letterSpacing: '-0.02em' }}>{stats.totalLandHa} ha</p><p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Land tracked</p></div>
            </div>
          </div>

          {/* Smart actions */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Smart Actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { Icon: UploadFarmersIcon, label: 'Upload Farmers', sub: 'Bulk CSV import', href: '/farmers/upload', primary: true },
                { Icon: GenerateDDSIcon, label: 'Generate DDS', sub: recent.length > 0 ? `${recent.length} shipment${recent.length > 1 ? 's' : ''} ready` : 'EU TRACES NT', href: '/dds/new', primary: false },
                { Icon: SatCheckIcon, label: 'Satellite Check', sub: stats.pendingFarmers > 0 ? `${stats.pendingFarmers} pending` : 'Verify plots', href: '/farmers', primary: false },
                { Icon: SupplierIcon, label: 'Add Supplier', sub: 'Supply chain', href: '/suppliers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, cursor: 'pointer', border: a.primary ? 'none' : '1px solid #e4eaf4', background: a.primary ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : '#f8fafc', transition: 'all 0.13s', textAlign: 'left', boxShadow: a.primary ? '0 2px 10px rgba(26,86,219,0.22)' : 'none', fontFamily: 'inherit' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; if (!a.primary) { el.style.background = '#eef2ff'; el.style.borderColor = '#c7d7fd'; } }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.background = a.primary ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : '#f8fafc'; el.style.borderColor = '#e4eaf4'; }}>
                  <span style={{ color: a.primary ? '#93c5fd' : '#64748b', flexShrink: 0, display: 'flex', alignItems: 'center' }}><a.Icon /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: a.primary ? '#fff' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#bfdbfe' : '#94a3b8' }}>{a.sub}</p>
                  </div>
                  <ArrowIcon color={a.primary ? '#93c5fd' : '#c7d7fd'} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ══ 5. BOTTOM ROW ════════════════════════════════════════ */}
        <div id="nx-bot-row" style={{ ...animBase, animationDelay: '0.25s', display: 'grid', gridTemplateColumns: '1fr 1.7fr', gap: 16 }}>
          {/* Shipment compliance bars */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipment Compliance</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all</button>
            </div>
            {busy ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{[1, 2, 3].map(i => <div key={i}><Skel h={12} r={4} /><div style={{ marginTop: 6 }}><Skel h={5} r={99} /></div></div>)}</div>
            ) : recent.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 12 }}>No shipments yet</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {recent.slice(0, 4).map(s => {
                  const sc = s.compliance_score ?? 0;
                  const hasScore = s.compliance_score !== null && s.compliance_score !== undefined;
                  const bc = sc >= 80 ? '#22c55e' : sc >= 50 ? '#f97316' : sc > 0 ? '#ef4444' : '#c7d7fd';
                  return (
                    <div key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/shipments/${s.id}`)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: hasScore ? bc : '#94a3b8' }}>{hasScore ? `${sc}%` : 'Pending'}</span>
                      </div>
                      <div style={{ height: 5, background: '#f0f4ff', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: hasScore ? `${Math.max(sc, 2)}%` : '100%', background: hasScore ? bc : '#e4eaf4', borderRadius: 99, transition: 'width 0.6s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>{s.destination_country} · {s.farmer_count} farmers</span>
                        <Pill s={s.status} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent shipments table */}
          <div style={{ ...C, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Recent Shipments</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 7, padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 420 }}>
                <thead>
                  <tr style={{ background: '#fafbfd', borderBottom: '1px solid #f0f4ff' }}>
                    {['Shipment', 'Destination', 'Farmers', 'Compliance', 'Status'].map(h => (
                      <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {busy ? (
                    <tr><td colSpan={5} style={{ padding: '14px 18px' }}><div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3].map(i => <Skel key={i} h={32} r={7} />)}</div></td></tr>
                  ) : recent.length === 0 ? (
                    <tr><td colSpan={5} style={{ padding: '36px 18px', textAlign: 'center' }}>
                      <div style={{ fontSize: 36, marginBottom: 8 }}>📦</div>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No shipments yet</p>
                      <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 14px' }}>Upload your first CSV to begin</p>
                      <button onClick={() => router.push('/farmers/upload')} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Upload farmers →</button>
                    </td></tr>
                  ) : recent.map(s => {
                    const sc = s.compliance_score;
                    const hasScore = sc !== null && sc !== undefined;
                    const bc = (sc ?? 0) >= 80 ? '#22c55e' : '#f97316';
                    return (
                      <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                        style={{ borderBottom: '1px solid #f8fafc', cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8fafc'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                        <td style={{ padding: '10px 14px' }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{s.shipment_name}</p>
                          <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{s.product_type}</p>
                        </td>
                        <td style={{ padding: '10px 14px', fontSize: 12, color: '#475569', whiteSpace: 'nowrap' }}>{s.destination_country}</td>
                        <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'center', fontWeight: 700, color: '#374151' }}>{s.farmer_count}</td>
                        <td style={{ padding: '10px 14px', minWidth: 100 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ flex: 1, height: 4, background: '#f0f4ff', borderRadius: 99 }}>
                              <div style={{ height: '100%', width: hasScore ? `${Math.max(sc!, 2)}%` : '0%', background: bc, borderRadius: 99 }} />
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', width: 28, textAlign: 'right', flexShrink: 0 }}>{hasScore ? `${sc}%` : '—'}</span>
                          </div>
                        </td>
                        <td style={{ padding: '10px 14px' }}><Pill s={s.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ══ 6. PLAN USAGE METERS ════════════════════════════════ */}
        <div style={{ ...C, ...animBase, animationDelay: '0.3s', overflow: 'hidden' }}>
          <div style={{ padding: '13px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Plan usage</p>
              <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                {plan} plan
                {plan === 'Free' && <span style={{ color: '#1a56db', marginLeft: 6, fontWeight: 600, cursor: 'pointer' }} onClick={() => router.push('/plans')}>· Upgrade for more →</span>}
              </p>
            </div>
            {plan === 'Free' && (
              <button onClick={() => router.push('/plans')}
                style={{ padding: '7px 16px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(124,58,237,0.3)' }}>
                Upgrade
              </button>
            )}
          </div>
          <div id="nx-usage-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { label: 'Shipments', used: stats.totalShipments, max: lim.ms },
              { label: 'Farmers', used: stats.totalFarmers, max: lim.mf },
              { label: 'Satellite checks', used: satChecksUsed, max: lim.msat },
              { label: 'DDS submitted', used: stats.totalDDS, max: lim.mdds },
            ].map((m, i) => {
              const pct = m.max > 0 ? Math.min(Math.round((m.used / m.max) * 100), 100) : 0;
              const near = pct >= 80 && pct < 100;
              const at = m.used >= m.max;
              const col = at ? '#ef4444' : near ? '#f59e0b' : '#1a56db';
              return (
                <div key={m.label} style={{ padding: '14px 20px', borderRight: i < 3 ? '1px solid #f1f5f9' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{m.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: col }}>{busy ? '…' : m.used}<span style={{ fontWeight: 400, color: '#94a3b8' }}>/{m.max}</span></span>
                  </div>
                  <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: busy ? '0%' : `${pct}%`, background: at ? '#ef4444' : near ? '#f59e0b' : 'linear-gradient(90deg,#1a56db,#3b82f6)', borderRadius: 99, transition: 'width 0.85s cubic-bezier(0.25,1,0.5,1)' }} />
                  </div>
                  {at && <p style={{ margin: '4px 0 0', fontSize: 10, color: '#ef4444', fontWeight: 700 }}>Limit reached</p>}
                  {near && !at && <p style={{ margin: '4px 0 0', fontSize: 10, color: '#d97706', fontWeight: 600 }}>{m.max - m.used} remaining</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ══ 7. EUDR STATUS STRIP ═════════════════════════════════ */}
        <div style={{ ...animBase, animationDelay: '0.35s', display: 'grid', gridTemplateColumns: plan === 'Free' ? '1fr 1fr' : '1fr', gap: 16 }} id="nx-eudr-grid">
          <div style={{ background: eudrActive ? 'linear-gradient(135deg,#fef2f2,#fee2e2)' : urgent ? 'linear-gradient(135deg,#fffbeb,#fef3c7)' : 'linear-gradient(135deg,#eff6ff,#dbeafe)', border: `1px solid ${eudrActive ? '#fecaca' : urgent ? '#fde68a' : '#bfdbfe'}`, borderRadius: 12, padding: '13px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {eudrActive ? <WarnIcon /> : <span style={{ fontSize: 18 }}>{urgent ? '⏰' : '🌍'}</span>}
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: deadlinePassed ? '#991b1b' : urgent ? '#92400e' : '#1e3a5f' }}>
                  {eudrActive ? 'EUDR enforcement is active — DDS filings are now mandatory' : `EUDR enforcement begins December 30, 2025 — ${daysToDeadline} days remaining`}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: eudrActive ? '#b91c1c' : urgent ? '#a16207' : '#1d4ed8' }}>
                  All coffee, cocoa &amp; soy EU shipments require verified DDS with satellite-checked GPS
                </p>
              </div>
            </div>
            <button onClick={() => router.push('/dds/new')}
              style={{ background: eudrActive ? '#dc2626' : urgent ? '#d97706' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', fontFamily: 'inherit' }}>
              Generate DDS now →
            </button>
          </div>

          {plan === 'Free' && (
            <div style={{ background: 'linear-gradient(135deg,#0d1f4e,#162d75)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 12, padding: '13px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', margin: '0 0 3px' }}>You are on the Free plan</p>
                <p style={{ fontSize: 11, color: '#93c5fd', margin: 0 }}>Pro gives you 200 shipments, AI advisor, unlimited DDS &amp; more</p>
              </div>
              <button onClick={() => router.push('/plans')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(124,58,237,0.4)', flexShrink: 0 }}>
                <UpgradeIcon /> Upgrade to Pro
              </button>
            </div>
          )}
        </div>

          </>
        )}
      </div>

      {/* ══ ENTERPRISE RESPONSIVE CSS — 5 breakpoints ═══════════ */}
      <style>{`
        @keyframes nx-fade-up {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }

        /* ── 1280px+ large desktop: wider gutters ─────────────── */
        @media (min-width: 1280px) {
          #nx-main-pad { padding: 24px 40px !important; }
        }

        /* ── 768–1023px tablet landscape ──────────────────────── */
        @media (max-width: 1023px) {
          #nx-main-pad  { padding: 16px 20px !important; }
          #nx-kpi-grid  { grid-template-columns: repeat(2,1fr) !important; }
          #nx-mid-row   { grid-template-columns: 1fr 1fr !important; }
          #nx-mid-row > div:last-child { grid-column: span 2; }
          #nx-bot-row   { grid-template-columns: 1fr !important; }
          #nx-usage-grid { grid-template-columns: repeat(2,1fr) !important; }
          #nx-hero-tiles { flex-wrap: wrap !important; }
          #nx-hero-h    { font-size: 17px !important; }
          #nx-eudr-grid { grid-template-columns: 1fr !important; }
        }

        /* ── 640–767px tablet portrait ────────────────────────── */
        @media (max-width: 767px) {
          #nx-main-pad  { padding: 12px 14px !important; gap: 12px !important; }
          #nx-kpi-grid  { grid-template-columns: repeat(2,1fr) !important; gap: 10px !important; }
          #nx-mid-row   { grid-template-columns: 1fr !important; }
          #nx-mid-row > div:last-child { grid-column: span 1; }
          #nx-bot-row   { grid-template-columns: 1fr !important; }
          #nx-usage-grid { grid-template-columns: repeat(2,1fr) !important; }
          #nx-refresh-btn { display: none !important; }
          .nx-btn-label { display: none !important; }
          #nx-upload-btn { padding: 8px 10px !important; }
          #nx-hero-tiles { display: none !important; }
          #nx-dashboard-header { padding: 0 14px !important; gap: 8px !important; }
          #nx-user-company-name { display: none !important; }
        }

        /* ── 480–639px large phone ─────────────────────────────── */
        @media (max-width: 639px) {
          #nx-kpi-grid   { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-usage-grid { grid-template-columns: 1fr 1fr !important; }
          #nx-topbar-right { gap: 6px !important; }
          header { padding: 0 16px !important; }
          #nx-db-title { font-size: 14px !important; }
        }

        /* ── 320–479px small phone (iPhone SE, Galaxy A) ──────── */
        @media (max-width: 479px) {
          #nx-kpi-grid   { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-usage-grid { grid-template-columns: 1fr 1fr !important; }
          #nx-main-pad   { padding: 10px 12px !important; gap: 10px !important; }
          header         { padding: 0 12px !important; }
        }
      `}</style>
    </div>
  );
}
