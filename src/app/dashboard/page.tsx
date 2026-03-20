'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Shipment } from '@/types';
import OnboardingWizard from '@/components/OnboardingWizard';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Stats {
  totalShipments: number; totalFarmers: number; compliantFarmers: number;
  pendingFarmers: number; riskFarmers: number; failedFarmers: number;
  totalDDS: number; totalLandHa: number;
}

// ─── Icon set — consistent 20px, dark strokes, themed per context ─────────────
const Icon = {
  Ship:    (c='#1a56db') => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20M6 20l1-8h10l1 8M8 12V7h8v5M12 7V4M10 4h4"/></svg>,
  Leaf:    (c='#059669') => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
  Globe:   (c='#7c3aed') => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  TrendUp: (c='#16a34a') => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  Check:   (c='currentColor') => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Warn:    () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  Sat:     (c='#1a56db') => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a13 13 0 0 0 0 17M20.5 3.5a13 13 0 0 1 0 17"/></svg>,
  Upload:  () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  Arrow:   (c='currentColor') => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={c} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
  Plus:    () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Clock:   () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
};

// ─── Donut Chart — bug-free, guards all edge cases ────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: {
  compliant: number; risk: number; pending: number; failed: number; total: number;
}) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 38;

  if (total === 0) return (
    <div style={{ width: 120, height: 120, borderRadius: '50%', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)', border: '2px dashed #e2e8f0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: 22 }}>🛰️</span>
      <span style={{ fontSize: 10, color: '#94a3b8', marginTop: 4, textAlign: 'center', fontWeight: 500 }}>No data yet</span>
    </div>
  );

  const segs = [
    { val: compliant, color: '#22c55e' },
    { val: risk,      color: '#f97316' },
    { val: pending,   color: '#cbd5e1' },
    { val: failed,    color: '#ef4444' },
  ];
  let off = 0;
  const scoreColor = score === 100 ? '#16a34a' : score >= 80 ? '#2563eb' : score >= 50 ? '#d97706' : '#dc2626';

  return (
    <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
      <svg width="120" height="120" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="38" fill="none" stroke="#f1f5f9" strokeWidth="11"/>
        {segs.map((s, i) => {
          const len = (s.val / total) * circ;
          const el = (
            <circle key={i} cx="50" cy="50" r="38" fill="none"
              stroke={s.color} strokeWidth="11"
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-off}
              strokeLinecap="butt"
            />
          );
          off += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 9, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 }}>verified</span>
      </div>
    </div>
  );
}

// ─── Sparkline with gradient fill ─────────────────────────────────────────────
function Sparkline({ values, color }: { values: number[]; color: string }) {
  const nonZero = values.some(v => v > 0);
  if (!nonZero) return (
    <div style={{ height: 36, display: 'flex', alignItems: 'center', paddingTop: 4 }}>
      <svg width="100%" height="2" style={{ display: 'block' }}>
        <line x1="0" y1="1" x2="100%" y2="1" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="4 3"/>
      </svg>
    </div>
  );
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${32 - (v / max) * 26}`).join(' ');
  const id = `sp${color.replace('#', '')}`;
  return (
    <svg width="100%" height="36" viewBox="0 0 100 36" preserveAspectRatio="none" style={{ display: 'block', marginTop: 4 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <polyline points={`0,36 ${pts} 100,36`} fill={`url(#${id})`} stroke="none"/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ─── Bar chart with tooltips ───────────────────────────────────────────────────
function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const [hov, setHov] = useState<number | null>(null);
  const max = Math.max(...data.map(d => d.value), 1);
  const total = data.reduce((s, d) => s + d.value, 0);

  if (total === 0) return (
    <div style={{ height: 80, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end' }}>
        {[14, 20, 10, 24, 8, 16].map((h, i) => (
          <div key={i} style={{ width: 16, height: h, borderRadius: '3px 3px 0 0', background: '#f1f5f9' }} />
        ))}
      </div>
      <span style={{ fontSize: 11, color: '#94a3b8' }}>No shipments yet</span>
    </div>
  );

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 80, padding: '0 2px' }}>
      {data.map((d, i) => {
        const h = Math.max((d.value / max) * 60, d.value > 0 ? 8 : 2);
        return (
          <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end', position: 'relative', cursor: 'default' }}
            onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)}>
            {hov === i && d.value > 0 && (
              <div style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: 4, background: '#0f172a', color: '#fff', fontSize: 10, fontWeight: 600, padding: '3px 7px', borderRadius: 5, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 10 }}>
                {d.value} shipment{d.value !== 1 ? 's' : ''}
              </div>
            )}
            <div style={{
              width: '100%', borderRadius: '4px 4px 0 0',
              background: d.value > 0
                ? hov === i
                  ? 'linear-gradient(180deg, #1e40af 0%, #1a56db 100%)'
                  : 'linear-gradient(180deg, #1a56db 0%, #3b82f6 100%)'
                : '#f1f5f9',
              height: `${h}px`,
              transition: 'all 0.15s',
              boxShadow: d.value > 0 && hov === i ? '0 2px 8px rgba(26,86,219,0.3)' : 'none',
            }}/>
            <span style={{ fontSize: 9, color: hov === i ? '#1a56db' : '#94a3b8', fontWeight: hov === i ? 700 : 400, transition: 'all 0.15s' }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
const Skel = ({ h = 16, w = '100%', r = 8 }: { h?: number; w?: string | number; r?: number }) => (
  <div style={{ height: h, width: w, borderRadius: r, background: 'linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

// ─── Status pill ──────────────────────────────────────────────────────────────
const Pill = ({ s }: { s: string }) => {
  const M: Record<string, [string, string]> = {
    draft:      ['#f1f5f9', '#475569'],
    processing: ['#dbeafe', '#1d4ed8'],
    completed:  ['#dcfce7', '#15803d'],
    paid:       ['#ede9fe', '#7c3aed'],
    active:     ['#dcfce7', '#15803d'],
  };
  const [bg, col] = M[s] ?? M.draft;
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 20, fontSize: 10, fontWeight: 700, background: bg, color: col, letterSpacing: '0.03em', textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{s}</span>;
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments } = useApp();

  const [stats, setStats] = useState<Stats>({
    totalShipments: 0, totalFarmers: 0, compliantFarmers: 0,
    pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0,
    totalDDS: 0, totalLandHa: 0,
  });
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthly, setMonthly] = useState<{ label: string; value: number }[]>([]);
  const [busy, setBusy] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setBusy(true);
    try {
      const [fRes, dRes, sRes, allS] = await Promise.all([
        supabase.from('shipment_farmers').select('satellite_status,land_area_hectares').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments').select('*').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }).limit(6),
        supabase.from('shipments').select('created_at').eq('user_id', user.id).is('deleted_at', null),
      ]);

      const f = fRes.data ?? [];
      const compliant = f.filter(x => x.satellite_status === 'compliant').length;
      const pending   = f.filter(x => x.satellite_status === 'pending').length;
      const risk      = f.filter(x => x.satellite_status === 'risk').length;
      const failed    = f.filter(x => x.satellite_status === 'failed').length;

      setStats({
        totalShipments: shipments.length,
        totalFarmers: f.length,
        compliantFarmers: compliant,
        pendingFarmers: pending,
        riskFarmers: risk,
        failedFarmers: failed,
        totalDDS: dRes.count ?? 0,
        totalLandHa: Math.round(f.reduce((s, x) => s + (Number(x.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecent((sRes.data ?? []) as Shipment[]);

      // 7-day trend
      const trend = Array(7).fill(0);
      const now = Date.now();
      (allS.data ?? []).forEach(s => {
        const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000);
        if (d < 7) trend[6 - d]++;
      });
      setWeekTrend(trend);

      // 6-month bar data
      const ML = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const cm = new Date().getMonth();
      const m: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) m[ML[(cm - i + 12) % 12]] = 0;
      (allS.data ?? []).forEach(s => {
        const d = new Date(s.created_at);
        const diff = (new Date().getFullYear() - d.getFullYear()) * 12 + new Date().getMonth() - d.getMonth();
        if (diff >= 0 && diff < 6) {
          const lbl = ML[d.getMonth()];
          if (lbl in m) m[lbl]++;
        }
      });
      setMonthly(Object.entries(m).map(([label, value]) => ({ label, value })));
      setLastRefresh(new Date());
    } catch (e) { console.error(e); }
    finally { setBusy(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);
  useEffect(() => { load(); }, [load]);

  // Derived values — memoised
  const compliancePct = useMemo(() =>
    stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0,
  [stats.totalFarmers, stats.compliantFarmers]);

  const daysToDeadline = useMemo(() =>
    Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000),
  []);

  const deadlinePassed = daysToDeadline <= 0;
  const urgent         = !deadlinePassed && daysToDeadline < 90;

  const needsAction = useMemo(() =>
    recent.filter(s => s.status !== 'completed').length,
  [recent]);

  // ── Guard: onboarding ───────────────────────────────────────────────────────
  if (!loading && user && user.onboarded === false) return <OnboardingWizard />;

  // ── Guard: loading ──────────────────────────────────────────────────────────
  if (loading || !user) return (
    <div style={{ minHeight: '100vh', background: '#f5f8ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 36, height: 36, border: '3px solid #dbeafe', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading dashboard…</p>
      </div>
    </div>
  );

  // ── Shared card style ───────────────────────────────────────────────────────
  const C: React.CSSProperties = {
    background: '#fff',
    border: '1px solid #e8edf5',
    borderRadius: 14,
    boxShadow: '0 1px 3px rgba(15,23,42,0.06)',
  };

  const planColor: Record<string, [string, string]> = {
    Free:       ['#f1f5f9', '#64748b'],
    Basic:      ['#dbeafe', '#1d4ed8'],
    Pro:        ['#ede9fe', '#7c3aed'],
    Enterprise: ['#fef3c7', '#b45309'],
  };
  const [planBg, planFg] = planColor[user.plan] ?? planColor.Free;

  return (
    <div style={{ minHeight: '100vh', background: '#f5f8ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ═══════════════════════════════════════════════════════════════
          TOPBAR
      ═══════════════════════════════════════════════════════════════ */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e8edf5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>Dashboard</h1>
            <span style={{ fontSize: 10, fontWeight: 700, background: planBg, color: planFg, padding: '2px 8px', borderRadius: 10, letterSpacing: '0.04em' }}>{user.plan}</span>
          </div>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
            {user.companyName}
            {lastRefresh && <><Icon.Clock /> Updated {lastRefresh.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</>}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={load} disabled={busy}
            style={{ background: 'none', border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 12px', fontSize: 12, color: '#64748b', cursor: 'pointer', fontWeight: 500 }}>
            {busy ? '…' : '↻ Refresh'}
          </button>
          <button onClick={() => router.push('/shipments')}
            style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 2px 8px rgba(26,86,219,0.28)' }}>
            <Icon.Plus /> Upload Farmers
          </button>
        </div>
      </header>

      <div style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ═══════════════════════════════════════════════════════════════
            1. COMMAND CENTRE BANNER
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{ background: 'linear-gradient(120deg, #0c1a3a 0%, #0f2460 50%, #1a56db 100%)', borderRadius: 16, padding: '22px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', boxShadow: '0 4px 24px rgba(26,86,219,0.22)', overflow: 'hidden', position: 'relative' }}>
          {/* Decorative circles */}
          <div style={{ position: 'absolute', right: 200, top: -40, width: 140, height: 140, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.06)' }} />
          <div style={{ position: 'absolute', right: 160, top: -60, width: 200, height: 200, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.04)' }} />

          <div style={{ position: 'relative' }}>
            <p style={{ margin: '0 0 3px', fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
              {compliancePct === 100 ? '✓ Fully Compliant' : needsAction > 0 ? `${needsAction} shipment${needsAction > 1 ? 's' : ''} need attention` : 'Action required'}
            </p>
            <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
              {compliancePct === 100 && stats.totalFarmers > 0
                ? `${user.companyName} — Ready for EU filing`
                : stats.totalFarmers === 0
                ? 'Welcome — add farmers to begin'
                : `${stats.compliantFarmers} of ${stats.totalFarmers} farmers satellite-verified`}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#bfdbfe' }}>
              {deadlinePassed
                ? '⚠️ EUDR enforcement period has started — file DDS immediately'
                : urgent
                ? `⚠️ Only ${daysToDeadline} days until enforcement — priority action needed`
                : `EUDR enforcement: December 30, 2025 · ${daysToDeadline} days remaining`}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, position: 'relative' }}>
            <div style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${deadlinePassed ? 'rgba(239,68,68,0.4)' : urgent ? 'rgba(251,191,36,0.4)' : 'rgba(255,255,255,0.15)'}`, borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 90 }}>
              <p style={{ margin: '0 0 2px', fontSize: 10, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Deadline</p>
              <p style={{ margin: '0 0 1px', fontSize: 22, fontWeight: 800, color: deadlinePassed ? '#f87171' : urgent ? '#fbbf24' : '#4ade80', lineHeight: 1 }}>
                {deadlinePassed ? 'Past' : `${daysToDeadline}d`}
              </p>
              <p style={{ margin: 0, fontSize: 9, color: '#93c5fd' }}>remaining</p>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${compliancePct === 100 ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.15)'}`, borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 90 }}>
              <p style={{ margin: '0 0 2px', fontSize: 10, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Compliance</p>
              <p style={{ margin: '0 0 1px', fontSize: 22, fontWeight: 800, color: compliancePct === 100 ? '#4ade80' : compliancePct >= 70 ? '#fbbf24' : '#f87171', lineHeight: 1 }}>{compliancePct}%</p>
              <p style={{ margin: 0, fontSize: 9, color: '#93c5fd' }}>{stats.totalFarmers} farmers</p>
            </div>
            <button onClick={() => router.push('/dds/new')}
              style={{ background: '#fff', color: '#1a56db', border: 'none', borderRadius: 10, padding: '0 22px', fontWeight: 700, fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,0.15)', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget).style.background = '#eff6ff'; }}
              onMouseLeave={e => { (e.currentTarget).style.background = '#fff'; }}>
              Generate DDS
            </button>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            2. WORKFLOW STEPPER — fixed alignment
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{ ...C, padding: '18px 32px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {[
              { label: 'Farmers',   sub: `${stats.totalFarmers} registered`, done: stats.totalFarmers > 0 },
              { label: 'Satellite', sub: `${stats.compliantFarmers} verified`, done: stats.compliantFarmers > 0 },
              { label: 'Shipments', sub: `${stats.totalShipments} active`, done: stats.totalShipments > 0 },
              { label: 'DDS Filed', sub: `${stats.totalDDS} submitted`, done: stats.totalDDS > 0 },
            ].map((step, i, arr) => (
              <div key={step.label} style={{ display: 'flex', alignItems: 'center', flex: i < arr.length - 1 ? 1 : 'none' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: step.done ? 'linear-gradient(135deg, #16a34a, #22c55e)' : '#f8fafc',
                    border: step.done ? 'none' : '2px solid #e2e8f0',
                    color: step.done ? '#fff' : '#94a3b8',
                    boxShadow: step.done ? '0 2px 8px rgba(22,163,74,0.25)' : 'none',
                    transition: 'all 0.3s',
                  }}>
                    {step.done ? <Icon.Check c="#fff" /> : <span style={{ fontSize: 12, fontWeight: 700 }}>{i + 1}</span>}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: step.done ? '#0f172a' : '#94a3b8' }}>{step.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: step.done ? '#16a34a' : '#cbd5e1', fontWeight: step.done ? 600 : 400 }}>{step.sub}</p>
                  </div>
                </div>
                {i < arr.length - 1 && (
                  <div style={{ flex: 1, height: 2, background: step.done ? 'linear-gradient(90deg, #22c55e, #e2e8f0)' : '#e2e8f0', margin: '0 12px', marginBottom: 28, borderRadius: 1 }} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            3. KPI CARDS
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[
            { label: 'Total Shipments',    val: stats.totalShipments, sub: 'Active exports',       Icon: () => Icon.Ship(),    accent: '#eff6ff', trend: weekTrend, trendColor: '#1a56db', href: '/shipments/list' },
            { label: 'Farmers',            val: stats.totalFarmers,   sub: `${stats.totalLandHa} ha land area`, Icon: () => Icon.Leaf(), accent: '#f0fdf4', trend: [],        trendColor: '#16a34a', href: '/farmers' },
            { label: 'DDS Submitted',      val: stats.totalDDS,       sub: 'EU filings',            Icon: () => Icon.Globe(),   accent: '#faf5ff', trend: [],        trendColor: '#7c3aed', href: '/dds' },
            {
              label: 'Compliance Rate',
              val: stats.totalFarmers === 0 ? '—' : `${compliancePct}%`,
              sub: stats.totalFarmers === 0 ? 'No farmers yet' : stats.riskFarmers > 0 ? `${stats.riskFarmers} plots at risk` : '✓ All plots verified',
              Icon: () => Icon.TrendUp(compliancePct >= 80 ? '#16a34a' : '#dc2626'),
              accent: compliancePct >= 80 ? '#f0fdf4' : '#fef2f2',
              trend: [], trendColor: '#16a34a', href: undefined,
            },
          ].map(card => (
            <div key={card.label}
              onClick={() => card.href && router.push(card.href)}
              style={{ ...C, padding: '18px', cursor: card.href ? 'pointer' : 'default', transition: 'all 0.15s' }}
              onMouseEnter={e => { if (card.href) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 6px 20px rgba(26,86,219,0.1)'; el.style.borderColor = '#bfdbfe'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = '0 1px 3px rgba(15,23,42,0.06)'; el.style.borderColor = '#e8edf5'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div style={{ background: card.accent, borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <card.Icon />
                </div>
                {card.href && <span style={{ color: '#cbd5e1' }}>{Icon.Arrow()}</span>}
              </div>
              {busy
                ? <><Skel h={28} w="60%" r={6} /><div style={{ marginTop: 6 }}><Skel h={11} w="80%" r={4} /></div></>
                : <>
                  <p style={{ margin: '0 0 2px', fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1, letterSpacing: '-0.02em' }}>{card.val}</p>
                  <p style={{ margin: '0 0 1px', fontSize: 12, fontWeight: 600, color: '#374151' }}>{card.label}</p>
                  <p style={{ margin: '0 0 8px', fontSize: 11, color: '#94a3b8' }}>{card.sub}</p>
                  {card.trend.length > 0 && <Sparkline values={card.trend} color={card.trendColor} />}
                </>
              }
            </div>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            4. MIDDLE ROW: Donut + Bar chart + Actions
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 14 }}>

          {/* Donut — satellite verification */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite Verification</p>
              <span style={{ background: '#f1f5f9', borderRadius: 8, padding: '2px 8px', fontSize: 10, fontWeight: 700, color: '#475569' }}>{stats.totalFarmers} farmers</span>
            </div>
            {busy ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <Skel h={120} w={120} r={60} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[1,2,3,4].map(i => <Skel key={i} h={12} r={4} />)}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <DonutChart compliant={stats.compliantFarmers} risk={stats.riskFarmers} pending={stats.pendingFarmers} failed={stats.failedFarmers} total={stats.totalFarmers} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { l: 'Compliant', v: stats.compliantFarmers, dot: '#22c55e', bg: '#dcfce7', tc: '#15803d' },
                    { l: 'At risk',   v: stats.riskFarmers,      dot: '#f97316', bg: '#ffedd5', tc: '#9a3412' },
                    { l: 'Pending',   v: stats.pendingFarmers,   dot: '#94a3b8', bg: '#f1f5f9', tc: '#475569' },
                    { l: 'Failed',    v: stats.failedFarmers,    dot: '#ef4444', bg: '#fee2e2', tc: '#991b1b' },
                  ].map(r => (
                    <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: r.dot, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: '#64748b' }}>{r.l}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ background: r.bg, color: r.tc, padding: '1px 7px', borderRadius: 8, fontSize: 11, fontWeight: 700 }}>{r.v}</span>
                        <span style={{ fontSize: 10, color: '#cbd5e1', width: 26, textAlign: 'right' }}>
                          {stats.totalFarmers > 0 ? `${Math.round((r.v / stats.totalFarmers) * 100)}%` : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Monthly shipments bar chart */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Monthly Shipments</p>
              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>6-month trend</span>
            </div>
            {busy ? <Skel h={80} r={8} /> : <BarChart data={monthly} />}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
              <div>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{stats.totalShipments}</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Total shipments</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1a56db', letterSpacing: '-0.02em' }}>{stats.totalLandHa} ha</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Land area tracked</p>
              </div>
            </div>
          </div>

          {/* Smart actions */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Smart Actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { emoji: '📤', label: 'Upload Farmers', sub: 'Bulk CSV import', href: '/shipments', primary: true },
                { emoji: '📋', label: 'Generate DDS', sub: recent.length > 0 ? `${recent.length} shipment${recent.length > 1 ? 's' : ''} available` : 'Create EU filing', href: '/dds/new', primary: false },
                { emoji: '🛰️', label: 'Run Satellite Check', sub: stats.pendingFarmers > 0 ? `${stats.pendingFarmers} plots pending` : 'Verify farm plots', href: '/farmers', primary: false },
                { emoji: '🤝', label: 'Add Supplier', sub: 'Manage supply chain', href: '/suppliers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, cursor: 'pointer', border: a.primary ? 'none' : '1px solid #e8edf5', background: a.primary ? 'linear-gradient(135deg, #1a56db, #3b82f6)' : '#f8fafc', transition: 'all 0.13s', textAlign: 'left', boxShadow: a.primary ? '0 2px 8px rgba(26,86,219,0.22)' : 'none' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; if (!a.primary) el.style.background = '#f1f5f9'; }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.background = a.primary ? 'linear-gradient(135deg, #1a56db, #3b82f6)' : '#f8fafc'; }}
                >
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{a.emoji}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: a.primary ? '#fff' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#bfdbfe' : '#94a3b8' }}>{a.sub}</p>
                  </div>
                  <span style={{ color: a.primary ? '#93c5fd' : '#cbd5e1', flexShrink: 0 }}>{Icon.Arrow(a.primary ? '#93c5fd' : '#cbd5e1')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            5. BOTTOM ROW: Compliance bars + Shipments table
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.7fr', gap: 14 }}>

          {/* Shipment compliance bars */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipment Compliance</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all</button>
            </div>
            {busy ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[1,2,3].map(i => <div key={i}><Skel h={12} r={4} /><div style={{ marginTop: 6 }}><Skel h={5} r={99} /></div></div>)}
              </div>
            ) : recent.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 12 }}>No shipments yet</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {recent.slice(0, 4).map(s => {
                  const sc = s.compliance_score ?? 0;
                  const hasScore = s.compliance_score !== null && s.compliance_score !== undefined;
                  const bc = sc >= 80 ? '#22c55e' : sc >= 50 ? '#f97316' : sc > 0 ? '#ef4444' : '#cbd5e1';
                  return (
                    <div key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/shipments/${s.id}`)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: hasScore ? bc : '#94a3b8' }}>
                          {hasScore ? `${sc}%` : 'Pending'}
                        </span>
                      </div>
                      <div style={{ height: 5, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: hasScore ? `${Math.max(sc, 2)}%` : '100%', background: hasScore ? bc : '#e2e8f0', borderRadius: 99, transition: 'width 0.6s ease' }} />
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
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Recent Shipments</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: '1px solid #bfdbfe', borderRadius: 7, padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
            </div>

            {/* Table header */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 55px 1fr 70px', padding: '8px 20px', background: '#fafbfc', borderBottom: '1px solid #f1f5f9', gap: 8 }}>
              {['Shipment', 'Destination', 'Farmers', 'Compliance', 'Status'].map(h => (
                <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
              ))}
            </div>

            {busy ? (
              <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[1,2,3].map(i => <Skel key={i} h={36} r={8} />)}
              </div>
            ) : recent.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>📦</div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No shipments yet</p>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 14px' }}>Upload your first CSV to start tracking</p>
                <button onClick={() => router.push('/shipments')} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Upload farmers →</button>
              </div>
            ) : recent.map(s => {
              const sc = s.compliance_score;
              const hasScore = sc !== null && sc !== undefined;
              const bc = (sc ?? 0) >= 80 ? '#22c55e' : '#f97316';
              return (
                <div key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                  style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 55px 1fr 70px', padding: '11px 20px', gap: 8, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}
                >
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</p>
                    <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{s.product_type}</p>
                  </div>
                  <span style={{ fontSize: 12, color: '#475569' }}>{s.destination_country}</span>
                  <span style={{ fontSize: 12, color: '#475569', textAlign: 'center' }}>{s.farmer_count}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ flex: 1, height: 4, background: '#f1f5f9', borderRadius: 99 }}>
                      <div style={{ height: '100%', width: hasScore ? `${Math.max(sc!, 2)}%` : '0%', background: bc, borderRadius: 99 }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', width: 28, textAlign: 'right', flexShrink: 0 }}>
                      {hasScore ? `${sc}%` : '—'}
                    </span>
                  </div>
                  <div><Pill s={s.status} /></div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            6. EUDR STATUS STRIP
        ═══════════════════════════════════════════════════════════════ */}
        <div style={{
          background: deadlinePassed
            ? 'linear-gradient(135deg, #fef2f2, #fee2e2)'
            : urgent
            ? 'linear-gradient(135deg, #fffbeb, #fef3c7)'
            : 'linear-gradient(135deg, #eff6ff, #dbeafe)',
          border: `1px solid ${deadlinePassed ? '#fecaca' : urgent ? '#fde68a' : '#bfdbfe'}`,
          borderRadius: 12, padding: '13px 20px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {deadlinePassed ? <Icon.Warn /> : <span style={{ fontSize: 18 }}>{urgent ? '⏰' : '🌍'}</span>}
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: deadlinePassed ? '#991b1b' : urgent ? '#92400e' : '#1e3a5f' }}>
                {deadlinePassed
                  ? 'EUDR enforcement is active — DDS filings are now mandatory'
                  : `EUDR enforcement begins December 30, 2025 — ${daysToDeadline} days remaining`}
              </p>
              <p style={{ margin: 0, fontSize: 11, color: deadlinePassed ? '#b91c1c' : urgent ? '#a16207' : '#1d4ed8' }}>
                All coffee, cocoa &amp; soy EU shipments require verified DDS with satellite-checked GPS
              </p>
            </div>
          </div>
          <button onClick={() => router.push('/dds/new')}
            style={{ background: deadlinePassed ? '#dc2626' : urgent ? '#d97706' : 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.12)' }}>
            Generate DDS now →
          </button>
        </div>

      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }
        @media (max-width: 1280px) {
          .nx-kpi  { grid-template-columns: repeat(2,1fr) !important; }
          .nx-mid  { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 900px) {
          .nx-bot  { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
