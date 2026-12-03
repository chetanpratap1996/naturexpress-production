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
import {
  Check,
  Package,
  Leaf,
  GlobeHemisphereEast,
  TrendUp,
  CaretRight,
  CaretDown,
  Plus,
  ArrowsClockwise,
  Clock,
  Warning,
  UploadSimple,
  FileText,
  Broadcast,
  UsersThree,
  ArrowUp,
  GearSix,
  SignOut,
  Planet,
} from '@phosphor-icons/react';

interface Stats {
  totalShipments: number; totalFarmers: number; compliantFarmers: number;
  pendingFarmers: number; riskFarmers: number; failedFarmers: number;
  totalDDS: number; submittedDDS: number; totalLandHa: number;
}

const ShipIcon = ({ color = '#0f4c3a' }: { color?: string }) => <Package size={20} weight="duotone" color={color} />;
const LeafIcon = ({ color = '#0f4c3a' }: { color?: string }) => <Leaf size={20} weight="duotone" color={color} />;
const GlobeIcon = ({ color = '#0f4c3a' }: { color?: string }) => <GlobeHemisphereEast size={20} weight="duotone" color={color} />;
const TrendIcon = ({ color = '#0f4c3a' }: { color?: string }) => <TrendUp size={20} weight="duotone" color={color} />;
const ArrowIcon = ({ color = '#94a3b8' }: { color?: string }) => <CaretRight size={13} weight="bold" color={color} />;
const PlusIcon = () => <Plus size={14} weight="bold" />;
const RefreshIcon = ({ spinning = false }: { spinning?: boolean }) => (
  <ArrowsClockwise size={13} weight="bold" style={spinning ? { animation: 'nx-spin 0.8s linear infinite' } : undefined} />
);
const ClockIcon = () => <Clock size={11} weight="duotone" color="#94a3b8" />;
const WarnIcon = () => <Warning size={18} weight="duotone" color="#f59e0b" />;
const UploadFarmersIcon = () => <UploadSimple size={15} weight="duotone" />;
const GenerateDDSIcon = () => <FileText size={15} weight="duotone" />;
const SatCheckIcon = () => <Broadcast size={15} weight="duotone" />;
const SupplierIcon = () => <UsersThree size={15} weight="duotone" />;
const UpgradeIcon = () => <ArrowUp size={12} weight="bold" />;
const SettingsIcon = () => <GearSix size={13} weight="duotone" />;
const LogoutIcon = () => <SignOut size={13} weight="duotone" />;

// ─── Donut Chart ──────────────────────────────────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: { compliant: number; risk: number; pending: number; failed: number; total: number }) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 38;
  const scoreColor = score === 100 ? '#16a34a' : score >= 80 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626';
  if (total === 0) return (
    <div style={{ width: 120, height: 120, borderRadius: '50%', background: '#f8fafc', border: '2px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: '#94a3b8' }}>
      <Planet size={28} weight="duotone" />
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
            <div style={{ width: '100%', borderRadius: '4px 4px 0 0', background: d.value > 0 ? (isHov ? '#0b3b2d' : '#0f4c3a') : '#f2f1ec', height: `${h}px`, transition: 'all 0.15s' }} />
            <span style={{ fontSize: 9, color: isHov ? '#0f4c3a' : '#8b928d', fontWeight: isHov ? 700 : 400 }}>{d.label}</span>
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
        <div style={{ width: 26, height: 26, borderRadius: 7, background: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, fontWeight: 700 }}>{initial}</div>
        <div style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}>
          <p id="nx-user-company-name" style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#0f172a', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.2 }}>{companyName || 'My Company'}</p>
          <span style={{ fontSize: 9, fontWeight: 700, background: planBg, color: planFg, padding: '2px 6px', borderRadius: 5, lineHeight: 1, letterSpacing: '0.02em' }}>{plan}</span>
        </div>
        <CaretDown size={13} weight="bold" color="#94a3b8" />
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
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', borderRadius: 8, border: 'none', background: '#0f4c3a', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 700, marginBottom: 3, fontFamily: 'inherit' }}>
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
  const { user, loading, logout } = useApp();
  const [stats, setStats] = useState<Stats>({ totalShipments: 0, totalFarmers: 0, compliantFarmers: 0, pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0, totalDDS: 0, submittedDDS: 0, totalLandHa: 0 });
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthly, setMonthly] = useState<{ label: string; value: number }[]>([]);
  const [busy, setBusy] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [lim, setLim] = useState({ ms: 3, mf: 50, msat: 10, mdds: 3 });

  const load = useCallback(async () => {
    if (!user?.id) return;
    setBusy(true);
    setLoadError(null);
    try {
      const [fRes, dRes, sRes, allS, limRes] = await Promise.all([
        supabase.from('shipment_farmers').select('satellite_status,land_area_hectares').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions').select('id,status').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments').select('*').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }).limit(6),
        supabase.from('shipments').select('created_at').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('plan_limits').select('max_shipments,max_farmers_total,max_satellite_checks,max_dds').eq('plan', user.plan ?? 'Free').single(),
      ]);
      const firstErr = fRes.error || dRes.error || sRes.error || allS.error;
      if (firstErr) {
        throw new Error(firstErr.message);
      }
      const f = fRes.data ?? [];
      const ddsRows = dRes.data ?? [];
      const allShipments = allS.data ?? [];
      const submittedDDS = ddsRows.filter(d => d.status === 'submitted' || d.status === 'approved').length;
      setStats({
        totalShipments: allShipments.length,
        totalFarmers: f.length,
        compliantFarmers: f.filter(x => x.satellite_status === 'compliant').length,
        pendingFarmers: f.filter(x => x.satellite_status === 'pending').length,
        riskFarmers: f.filter(x => x.satellite_status === 'risk').length,
        failedFarmers: f.filter(x => x.satellite_status === 'failed').length,
        totalDDS: ddsRows.length,
        submittedDDS,
        totalLandHa: Math.round(f.reduce((s, x) => s + (Number(x.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecent((sRes.data ?? []) as Shipment[]);
      const trend = Array(7).fill(0);
      const now = Date.now();
      allShipments.forEach(s => { const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000); if (d >= 0 && d < 7) trend[6 - d]++; });
      setWeekTrend(trend);
      const ML = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const shipDates = allShipments.map(s => new Date(s.created_at)).sort((a, b) => b.getTime() - a.getTime());
      const anchor = shipDates.length > 0 && (Date.now() - shipDates[0].getTime()) > 150 * 86400000 ? shipDates[0] : new Date();
      const cm = anchor.getMonth();
      const cy = anchor.getFullYear();
      const m: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) m[ML[(cm - i + 12) % 12]] = 0;
      shipDates.forEach(d => { const diff = (cy - d.getFullYear()) * 12 + cm - d.getMonth(); if (diff >= 0 && diff < 6) { const lbl = ML[d.getMonth()]; if (lbl in m) m[lbl]++; } });
      setMonthly(Object.entries(m).map(([label, value]) => ({ label, value })));
      if (limRes.data) {
        setLim({ ms: limRes.data.max_shipments, mf: limRes.data.max_farmers_total, msat: limRes.data.max_satellite_checks, mdds: limRes.data.max_dds });
      }
      setLastRefresh(new Date());
    } catch (e) {
      console.error(e);
      setLoadError(e instanceof Error ? e.message : 'Unable to sync workspace metrics.');
    }
    finally { setBusy(false); }
  }, [user?.id, user?.plan]);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);
  useEffect(() => { load(); }, [load]);

  const compliancePct = useMemo(() => stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0, [stats.totalFarmers, stats.compliantFarmers]);
  const daysToDeadline = useMemo(() => Math.ceil((new Date('2026-12-30').getTime() - Date.now()) / 86400000), []);
  const deadlinePassed = daysToDeadline <= 0;
  const eudrActive = deadlinePassed;
  const urgent = !deadlinePassed && daysToDeadline < 90;
  const needsAction = useMemo(() => recent.filter(s => s.status === 'draft').length, [recent]);
  const shipmentsReady = useMemo(() => recent.length > 0 && recent.every(s => (s.compliance_score ?? 0) >= 80), [recent]);
  const isZeroState = !busy && stats.totalFarmers === 0 && stats.totalShipments === 0;

  useEffect(() => {
    if (!loading && user && !busy && !localStorage.getItem('nx_tour_done')) {
      const driverObj = driver({
        showProgress: true,
        steps: [
          { element: '#nx-dashboard-header', popover: { title: 'Welcome to NatureXpress!', description: 'Let’s get your coffee exports EUDR compliant.', side: 'bottom', align: 'start' } },
          { element: '#nx-upload-btn', popover: { title: '1. Upload Farmers', description: 'Start by uploading your farmer list and their GPS polygons using our CSV template.', side: 'bottom', align: 'end' } },
          { element: '#nx-tour-supplier-btn', popover: { title: 'Invite Field Staff', description: 'Need your local team to collect GPS data? Invite them to the Supplier Portal.', side: 'right', align: 'start' } },
        ],
        onDestroyStarted: () => {
          localStorage.setItem('nx_tour_done', 'true');
          driverObj.destroy();
        }
      });
      setTimeout(() => driverObj.drive(), 500);
    }
  }, [loading, user, busy]);

  if (!loading && user && user.onboarded === false) return <OnboardingWizard />;
  if (loading || !user) return (
    <div style={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', background: '#f7f7f4', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #d6dfd9', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 13, color: '#5c635e', margin: 0 }}>Loading dashboard…</p>
      </div>
    </div>
  );

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, boxShadow: '0 1px 3px rgba(20,24,21,0.03)', transition: 'all 0.25s ease' };
  const planBadge: Record<string, [string, string]> = { Free: ['#f2f1ec', '#5c635e'], Basic: ['#eaf2ee', '#0f4c3a'], Pro: ['#f4f3ee', '#141815'], Enterprise: ['#fef3c7', '#92400e'] };
  const [planBg, planFg] = planBadge[user.plan] ?? planBadge.Free;
  const plan = user.plan ?? 'Free';

  const satChecksUsed = stats.compliantFarmers + stats.riskFarmers + stats.failedFarmers;

  const animBase = { opacity: 0, animation: 'nx-fade-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards' };

  return (
    <div style={{ flex: 1, width: '100%', display: 'flex', flexDirection: 'column', background: '#f7f7f4', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ══ TOPBAR ══════════════════════════════════════════════════ */}
      <header id="nx-dashboard-header" style={{ ...animBase, height: 60, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 id="nx-db-title" style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>Dashboard</h1>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 1 }}>
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{user.companyName}</p>
              {lastRefresh && <><ClockIcon /><span style={{ fontSize: 10, color: '#94a3b8' }}>{lastRefresh.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></>}
            </div>
          </div>
        </div>
        <div id="nx-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button id="nx-refresh-btn" onClick={load} disabled={busy}
            style={{ background: '#fafaf8', border: '1px solid #e5e4de', borderRadius: 8, padding: '7px 12px', fontSize: 12, color: '#5c635e', cursor: busy ? 'not-allowed' : 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
            <RefreshIcon spinning={busy} /><span className="nx-btn-label">{busy ? 'Syncing…' : 'Refresh'}</span>
          </button>
          <button id="nx-upload-btn" onClick={() => router.push('/farmers/upload')}
            style={{ background: '#0f4c3a', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontFamily: 'inherit' }}>
            <PlusIcon /><span className="nx-btn-label">Upload Farmers</span>
          </button>
          <UserMenu companyName={user.companyName} email={user.email} plan={plan} planBg={planBg} planFg={planFg} onLogout={logout} router={router} />
        </div>
      </header>

      <div id="nx-main-pad" style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {loadError && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <WarnIcon />
              <span style={{ fontSize: 12, fontWeight: 600, color: '#991b1b' }}>Failed to refresh metrics: {loadError}</span>
            </div>
            <button onClick={load} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #fca5a5', background: '#fff', color: '#b91c1c', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              Retry
            </button>
          </div>
        )}

        <>
            {/* ══ 1. ENTERPRISE STATUS BAR ═══════════════════════════════ */}
        <div style={{ ...C, ...animBase, animationDelay: '0.05s', padding: '16px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flexWrap: 'wrap' }}>
            <span style={{
              width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
              background: compliancePct === 100 && shipmentsReady ? '#22c55e' : '#f59e0b',
              boxShadow: compliancePct === 100 && shipmentsReady ? '0 0 0 4px #dcfce7' : '0 0 0 4px #fef3c7',
            }} />
            <div>
              <h2 id="nx-hero-h" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                {compliancePct === 100 && stats.totalFarmers > 0 && shipmentsReady
                  ? 'All shipments verified and ready for EU customs'
                  : stats.totalFarmers === 0
                    ? 'Import farm plots to start verification'
                    : `${stats.compliantFarmers}/${stats.totalFarmers} farms verified · ${needsAction} draft shipment${needsAction !== 1 ? 's' : ''} need review`}
              </h2>
            </div>
            <span style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 99,
              background: eudrActive ? '#fef2f2' : urgent ? '#fffbeb' : '#eaf2ee',
              color: eudrActive ? '#b91c1c' : urgent ? '#b45309' : '#0f4c3a',
              border: `1px solid ${eudrActive ? '#fecaca' : urgent ? '#fde68a' : '#cce0d6'}`,
              fontVariantNumeric: 'tabular-nums',
            }}>
              {eudrActive ? 'EUDR Enforcement Active' : `${daysToDeadline}d to EUDR deadline`}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => router.push('/pre-purchase')}
              style={{ background: '#f8fafc', color: '#334155', border: '1px solid #e2e8f0', borderRadius: 9, padding: '8px 14px', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
              Pre-Purchase Check
            </button>
            <button onClick={() => router.push('/shipments/list')}
              style={{ background: '#f8fafc', color: '#334155', border: '1px solid #e2e8f0', borderRadius: 9, padding: '8px 14px', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
              Review Shipments
            </button>
            <button onClick={() => router.push('/dds/new')}
              style={{ background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 16px', fontWeight: 600, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>
              New EU Filing →
            </button>
          </div>
        </div>

        {/* ══ 2. ZERO-STATE QUICK-START CHECKLIST ═════════════════════ */}
        {isZeroState && (
          <div style={{ ...C, ...animBase, animationDelay: '0.1s', padding: '16px 20px', background: 'linear-gradient(135deg, #ffffff 0%, #f4f7f5 100%)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Get EUDR-ready in 4 steps</p>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#64748b' }}>Screen supplier polygons before buying, or import your farm list to generate TRACES NT filings.</p>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#0f4c3a', background: '#eaf2ee', padding: '3px 10px', borderRadius: 99 }}>0 / 4 completed</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
              {[
                { step: '1', title: 'Pre-Purchase Check', sub: 'Screen GeoJSON/KML before advance', href: '/pre-purchase', cta: 'Screen Lot →' },
                { step: '2', title: 'Import Farm Plots', sub: 'CSV, Excel, KML or GeoJSON', href: '/shipments/import', cta: 'Import Farms →' },
                { step: '3', title: 'Forest Satellite Check', sub: 'Verify zero deforestation', href: '/farmers', cta: 'Open Map →' },
                { step: '4', title: 'Submit EU Filing (DDS)', sub: 'Export customs-ready dossier', href: '/dds/new', cta: 'Create DDS →' },
              ].map(item => (
                <button key={item.step} onClick={() => router.push(item.href)}
                  style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 11, border: '1px solid #e5e4de', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', display: 'flex', flexDirection: 'column', gap: 4, transition: 'all 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#0f4c3a'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e4de'; e.currentTarget.style.transform = ''; }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#0f4c3a', background: '#eaf2ee', width: 20, height: 20, borderRadius: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{item.step}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#0f4c3a' }}>{item.cta}</span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{item.title}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>{item.sub}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ══ 3. KPI CARDS ═════════════════════════════════════════ */}
        <div id="nx-kpi-grid" style={{ ...animBase, animationDelay: '0.15s', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          {[
            { label: 'Total Shipments', numVal: stats.totalShipments, sub: 'Active exports', IconEl: <ShipIcon />, accent: '#f4f3ee', trend: weekTrend, trendColor: '#0f4c3a', href: '/shipments/list' },
            { label: 'Farm Plots', numVal: stats.totalFarmers, sub: `${stats.totalLandHa} ha tracked`, IconEl: <LeafIcon />, accent: '#f4f3ee', trend: [], trendColor: '#0f4c3a', href: '/farmers' },
            { label: 'EU Filings', numVal: stats.submittedDDS, sub: `${stats.totalDDS} total (${stats.totalDDS - stats.submittedDDS} draft/pending)`, IconEl: <GlobeIcon />, accent: '#f4f3ee', trend: [], trendColor: '#0f4c3a', href: '/dds' },
            { label: 'Forest Verified', numVal: compliancePct, suffix: '%', noAnimate: stats.totalFarmers === 0, sub: stats.totalFarmers === 0 ? 'No farms yet' : stats.riskFarmers > 0 ? `${stats.riskFarmers} plots flagged` : 'No deforestation', IconEl: <TrendIcon color={stats.totalFarmers === 0 ? '#5c635e' : compliancePct >= 80 ? '#0f4c3a' : '#b91c1c'} />, accent: stats.totalFarmers === 0 ? '#f4f3ee' : compliancePct >= 80 ? '#eaf2ee' : '#fef2f2', trend: [], trendColor: '#0f4c3a', href: undefined },
          ].map(card => (
            <div key={card.label}
              onClick={() => card.href && router.push(card.href)}
              style={{ ...C, padding: '20px', cursor: card.href ? 'pointer' : 'default', transition: 'all 0.25s cubic-bezier(0.16,1,0.3,1)' }}
              onMouseEnter={e => { if (card.href) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-3px)'; el.style.boxShadow = '0 10px 26px rgba(20,24,21,0.06)'; el.style.borderColor = '#c8d6ce'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = C.boxShadow as string; el.style.borderColor = '#e5e4de'; }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ background: card.accent, borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.IconEl}</div>
                {card.href && <ArrowIcon color="#b5bcb7" />}
              </div>
              {busy
                ? <><Skel h={28} w="55%" r={6} /><div style={{ marginTop: 6 }}><Skel h={11} w="80%" r={4} /></div></>
                : <>
                  <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 800, color: '#141815', lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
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
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Forest Check</p>
              <span style={{ background: '#eaf2ee', color: '#0f4c3a', borderRadius: 8, padding: '2px 8px', fontSize: 10, fontWeight: 700 }}>{stats.totalFarmers} farms</span>
            </div>
            {busy ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><Skel h={120} w={120} r={60} /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3, 4].map(i => <Skel key={i} h={12} r={4} />)}</div></div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <DonutChart compliant={stats.compliantFarmers} risk={stats.riskFarmers} pending={stats.pendingFarmers} failed={stats.failedFarmers} total={stats.totalFarmers} />
                <div style={{ flex: 1, minWidth: 80, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[
                    { l: 'Compliant', status: 'compliant', v: stats.compliantFarmers, dot: '#22c55e', bg: '#dcfce7', tc: '#15803d' },
                    { l: 'At risk', status: 'risk', v: stats.riskFarmers, dot: '#f97316', bg: '#ffedd5', tc: '#9a3412' },
                    { l: 'Pending', status: 'pending', v: stats.pendingFarmers, dot: '#94a3b8', bg: '#f1f5f9', tc: '#475569' },
                    { l: 'Failed', status: 'failed', v: stats.failedFarmers, dot: '#ef4444', bg: '#fee2e2', tc: '#991b1b' },
                  ].map(r => (
                    <button key={r.l} type="button" onClick={() => router.push(`/farmers?status=${r.status}`)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'transparent', border: 'none', padding: '3px 4px', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.12s' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: r.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: '#64748b' }}>{r.l}</span>
                      </div>
                      <span style={{ background: r.bg, color: r.tc, padding: '1px 7px', borderRadius: 8, fontSize: 11, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{r.v}</span>
                    </button>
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
              <div style={{ textAlign: 'right' }}><p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f4c3a', letterSpacing: '-0.02em' }}>{stats.totalLandHa} ha</p><p style={{ margin: 0, fontSize: 10, color: '#8b928d' }}>Land tracked</p></div>
            </div>
          </div>

          {/* Smart actions */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Quick Actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { Icon: UploadFarmersIcon, label: 'Import Farms', sub: 'Excel, CSV, KML, GeoJSON', href: '/shipments/import', primary: true },
                { Icon: GenerateDDSIcon, label: 'Create EU Filing', sub: recent.length > 0 ? `${recent.length} shipment${recent.length > 1 ? 's' : ''} available` : 'Export customs file', href: '/dds/new', primary: false },
                { Icon: SatCheckIcon, label: 'Forest Check', sub: stats.pendingFarmers > 0 ? `${stats.pendingFarmers} pending` : 'View farm map', href: '/farmers', primary: false },
                { Icon: SupplierIcon, label: 'Suppliers & Field', sub: 'WhatsApp GPS links', href: '/suppliers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, cursor: 'pointer', border: a.primary ? 'none' : '1px solid #e5e4de', background: a.primary ? '#0f4c3a' : '#fafaf8', transition: 'all 0.13s', textAlign: 'left', fontFamily: 'inherit' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; if (a.primary) { el.style.background = '#0b3b2d'; } else { el.style.background = '#f2f1ec'; el.style.borderColor = '#d6d4cc'; } }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.background = a.primary ? '#0f4c3a' : '#fafaf8'; el.style.borderColor = '#e5e4de'; }}>
                  <span style={{ color: a.primary ? '#a7f3d0' : '#5c635e', flexShrink: 0, display: 'flex', alignItems: 'center' }}><a.Icon /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: a.primary ? '#fff' : '#141815', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#d1fae5' : '#8b928d' }}>{a.sub}</p>
                  </div>
                  <ArrowIcon color={a.primary ? '#a7f3d0' : '#b5bcb7'} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ══ 5. UNIFIED RECENT SHIPMENTS & COMPLIANCE ═════════════ */}
        <div style={{ ...C, ...animBase, animationDelay: '0.25s', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f2f1ec', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#141815' }}>Recent Shipments &amp; Compliance</p>
            <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#0f4c3a', background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 7, padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 480 }}>
              <thead>
                <tr style={{ background: '#fafaf8', borderBottom: '1px solid #f2f1ec' }}>
                  {['Shipment', 'Destination', 'Farmers', 'Land Area', 'Compliance', 'Status'].map(h => (
                    <th key={h} style={{ padding: '8px 14px', textAlign: h === 'Farmers' ? 'center' : 'left', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {busy ? (
                  <tr><td colSpan={6} style={{ padding: '14px 18px' }}><div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1, 2, 3].map(i => <Skel key={i} h={32} r={7} />)}</div></td></tr>
                ) : recent.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: '36px 18px', textAlign: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: '#f4f3ee', border: '1px solid #e5e4de', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', color: '#0f4c3a' }}>
                      <Package size={24} weight="duotone" />
                    </div>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#141815', margin: '0 0 4px' }}>No shipments yet</p>
                    <p style={{ fontSize: 11, color: '#8b928d', margin: '0 0 14px' }}>Import your first CSV/GeoJSON to begin</p>
                    <button onClick={() => router.push('/shipments/import')} style={{ background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Import farms →</button>
                  </td></tr>
                ) : recent.map(s => {
                  const sc = s.compliance_score ?? 0;
                  const hasScore = s.compliance_score !== null && s.compliance_score !== undefined;
                  const bc = sc >= 80 ? '#22c55e' : sc >= 50 ? '#f97316' : '#ef4444';
                  return (
                    <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                      style={{ borderBottom: '1px solid #f8fafc', cursor: 'pointer', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                      <td style={{ padding: '10px 14px' }}>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{s.shipment_name}</p>
                        <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{s.product_type}</p>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#475569', whiteSpace: 'nowrap' }}>{s.destination_country}</td>
                      <td style={{ padding: '10px 14px', fontSize: 12, textAlign: 'center', fontWeight: 700, color: '#374151', fontVariantNumeric: 'tabular-nums' }}>{s.farmer_count}</td>
                      <td style={{ padding: '10px 14px', fontSize: 12, color: '#475569', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{s.total_land_area > 0 ? `${Number(s.total_land_area).toFixed(1)} ha` : '—'}</td>
                      <td style={{ padding: '10px 14px', minWidth: 120 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div style={{ flex: 1, height: 5, background: '#f2f1ec', borderRadius: 99 }}>
                            <div style={{ height: '100%', width: hasScore ? `${Math.max(sc, 2)}%` : '0%', background: bc, borderRadius: 99 }} />
                          </div>
                          <span style={{ fontSize: 11, fontWeight: 700, color: hasScore ? bc : '#94a3b8', width: 32, textAlign: 'right', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{hasScore ? `${sc}%` : '—'}</span>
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

        {/* ══ 6. PLAN USAGE METERS ════════════════════════════════ */}
        <div style={{ ...C, ...animBase, animationDelay: '0.3s', overflow: 'hidden' }}>
          <div style={{ padding: '13px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Plan usage</p>
              <p style={{ margin: 0, fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                {plan} plan
                {plan === 'Free' && <span style={{ color: '#0f4c3a', marginLeft: 6, fontWeight: 600, cursor: 'pointer' }} onClick={() => router.push('/plans')}>· Upgrade for more →</span>}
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
              const col = at ? '#dc2626' : near ? '#d97706' : '#0f4c3a';
              return (
                <div key={m.label} style={{ padding: '14px 20px', borderRight: i < 3 ? '1px solid #f2f1ec' : 'none' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#37413b' }}>{m.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: col, fontVariantNumeric: 'tabular-nums' }}>{busy ? '…' : m.used}<span style={{ fontWeight: 400, color: '#8b928d' }}>/{m.max}</span></span>
                  </div>
                  <div style={{ height: 6, background: '#f2f1ec', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: busy ? '0%' : `${pct}%`, background: at ? '#dc2626' : near ? '#d97706' : '#0f4c3a', borderRadius: 99, transition: 'width 0.85s cubic-bezier(0.25,1,0.5,1)' }} />
                  </div>
                  {at && <p style={{ margin: '4px 0 0', fontSize: 10, color: '#ef4444', fontWeight: 700 }}>Limit reached</p>}
                  {near && !at && <p style={{ margin: '4px 0 0', fontSize: 10, color: '#d97706', fontWeight: 600 }}>{m.max - m.used} remaining</p>}
                </div>
              );
            })}
          </div>
        </div>

          {/* Enterprise upgrade strip (only for Free plan) */}
          {plan === 'Free' && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '13px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', margin: '0 0 2px' }}>Trial Mode (5-Plot Pre-Purchase Check)</p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Upgrade to Growth (₹24,999/qtr) or Pro Annual (₹89,000/yr) for up to 2,500 unique farms &amp; EU-ready DDS packs.</p>
              </div>
              <button onClick={() => router.push('/plans')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 9, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit', flexShrink: 0 }}>
                <UpgradeIcon /> Upgrade to Pro
              </button>
            </div>
          )}

          </>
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
