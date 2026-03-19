'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Shipment } from '@/types';
import OnboardingWizard from '@/components/OnboardingWizard';

interface Stats {
  totalShipments: number; totalFarmers: number; compliantFarmers: number;
  pendingFarmers: number; riskFarmers: number; failedFarmers: number;
  totalDDS: number; totalLandHa: number;
}

// ─── Thematic SVG icons (dark, visible on white bg) ──────────────────────────
const DI = {
  // Satellite dish — for shipments/compliance
  Satellite: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="19" r="2"/><line x1="5" y1="17" x2="5" y2="14"/><path d="M9 19c0-2.2-1.8-4-4-4"/><path d="M13 19a8 8 0 0 0-8-8"/><path d="M13 9l3-3m0 0l3-3m-3 3l-3-3m3 3l3 3"/></svg>,
  // Cargo ship — shipments
  Ship:      () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20M6 20l1-8h10l1 8M8 12V7h8v5"/><path d="M12 7V4M10 4h4"/></svg>,
  // Leaf/plant — farmers
  Leaf:      () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
  // Globe + check — DDS/compliance
  Globe:     () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#7c3aed" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  // Trending up — compliance rate
  Trend:     () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  TrendRed:  () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>,
  // Upload arrow
  Upload:    () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  Plus:      () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
};

// ─── SVG Donut Chart ──────────────────────────────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: {
  compliant: number; risk: number; pending: number; failed: number; total: number;
}) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 40;
  if (total === 0) return (
    <div style={{ width: 130, height: 130, borderRadius: '50%', background: '#f1f5f9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>No data</span>
    </div>
  );
  const segs = [
    { val: compliant, color: '#22c55e' },
    { val: risk,      color: '#f97316' },
    { val: pending,   color: '#94a3b8' },
    { val: failed,    color: '#ef4444' },
  ];
  let off = 0;
  const scoreColor = score === 100 ? '#16a34a' : score >= 70 ? '#d97706' : '#dc2626';
  return (
    <div style={{ position: 'relative', width: 130, height: 130, flexShrink: 0 }}>
      <svg width="130" height="130" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="13"/>
        {segs.map((s, i) => {
          const len = total > 0 ? (s.val / total) * circ : 0;
          const el = <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={s.color} strokeWidth="13"
            strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-off} strokeLinecap="butt"/>;
          off += len; return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>verified</span>
      </div>
    </div>
  );
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.length || values.every(v => v === 0)) return (
    <div style={{ height: 32, display: 'flex', alignItems: 'center' }}>
      <span style={{ fontSize: 10, color: '#94a3b8' }}>No trend yet</span>
    </div>
  );
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${34 - (v / max) * 28}`).join(' ');
  const id = `sg${color.replace('#', '')}`;
  return (
    <svg width="100%" height="34" viewBox="0 0 100 34" preserveAspectRatio="none">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.25"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      <polyline points={`0,34 ${pts} 100,34`} fill={`url(#${id})`} stroke="none"/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 72, padding: '0 2px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <div title={`${d.label}: ${d.value}`} style={{
            width: '100%', borderRadius: '3px 3px 0 0',
            background: d.value > 0 ? 'linear-gradient(180deg, #1a56db 0%, #3b82f6 100%)' : '#e2e8f0',
            height: `${Math.max((d.value / max) * 58, d.value > 0 ? 6 : 2)}px`,
            transition: 'height 0.5s ease',
            boxShadow: d.value > 0 ? '0 2px 6px rgba(26,86,219,0.2)' : 'none',
          }} />
          <span style={{ fontSize: 9, color: '#94a3b8', whiteSpace: 'nowrap' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments } = useApp();
  const [stats, setStats] = useState<Stats>({ totalShipments: 0, totalFarmers: 0, compliantFarmers: 0, pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0, totalDDS: 0, totalLandHa: 0 });
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthly, setMonthly] = useState<{ label: string; value: number }[]>([]);
  const [busy, setBusy] = useState(true);

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setBusy(true);
    try {
      const [fRes, dRes, sRes, allS] = await Promise.all([
        supabase.from('shipment_farmers').select('satellite_status,land_area_hectares').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments').select('*').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }).limit(5),
        supabase.from('shipments').select('created_at').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: true }),
      ]);
      const f = fRes.data ?? [];
      setStats({
        totalShipments: shipments.length,
        totalFarmers: f.length,
        compliantFarmers: f.filter(x => x.satellite_status === 'compliant').length,
        pendingFarmers:   f.filter(x => x.satellite_status === 'pending').length,
        riskFarmers:      f.filter(x => x.satellite_status === 'risk').length,
        failedFarmers:    f.filter(x => x.satellite_status === 'failed').length,
        totalDDS: dRes.count ?? 0,
        totalLandHa: Math.round(f.reduce((s, x) => s + (Number(x.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecent((sRes.data ?? []) as Shipment[]);

      // 7-day sparkline
      const trend = Array(7).fill(0);
      const now = Date.now();
      (allS.data ?? []).forEach(s => {
        const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000);
        if (d < 7) trend[6 - d]++;
      });
      setWeekTrend(trend);

      // 6-month bar
      const ML = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const cm = new Date().getMonth();
      const m: Record<string, number> = {};
      for (let i = 5; i >= 0; i--) m[ML[(cm - i + 12) % 12]] = 0;
      (allS.data ?? []).forEach(s => {
        const d = new Date(s.created_at);
        const diff = (new Date().getFullYear() - d.getFullYear()) * 12 + new Date().getMonth() - d.getMonth();
        if (diff >= 0 && diff < 6 && ML[d.getMonth()] in m) m[ML[d.getMonth()]]++;
      });
      setMonthly(Object.entries(m).map(([label, value]) => ({ label, value })));
    } catch (e) { console.error(e); }
    finally { setBusy(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { load(); }, [load]);

  // Show onboarding wizard for new users
  if (!loading && user && user.onboarded === false) {
    return <OnboardingWizard />;
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f5f8ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 38, height: 38, border: '3px solid #dbeafe', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#6b7280', fontSize: 13, margin: 0 }}>Loading dashboard…</p>
      </div>
    </div>
  );
  if (!user) return null;

  const pct = stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0;
  const days = Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000);
  const urgent = days < 90;
  const C = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' };

  const pill = (s: string) => {
    const M: Record<string, [string, string]> = { draft: ['#f1f5f9','#64748b'], processing: ['#dbeafe','#1d4ed8'], completed: ['#dcfce7','#166534'], paid: ['#ede9fe','#7c3aed'] };
    const [bg, col] = M[s] ?? M.draft;
    return <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: bg, color: col, whiteSpace: 'nowrap' }}>{s}</span>;
  };

  const KPI_CARDS = [
    { label: 'Total Shipments',    val: busy ? '—' : stats.totalShipments, sub: 'Active exports',         Icon: DI.Ship,   accent: '#eff6ff', trend: weekTrend, trendColor: '#1a56db', href: '/shipments/list' },
    { label: 'Farmers Registered', val: busy ? '—' : stats.totalFarmers,   sub: `${stats.totalLandHa} ha land`, Icon: DI.Leaf,   accent: '#f0fdf4', trend: [],        trendColor: '#16a34a', href: '/farmers' },
    { label: 'DDS Submitted',      val: busy ? '—' : stats.totalDDS,       sub: 'EU filings',            Icon: DI.Globe,  accent: '#faf5ff', trend: [],        trendColor: '#7c3aed', href: '/dds' },
    { label: 'Compliance Rate',    val: busy ? '—' : `${pct}%`,            sub: stats.riskFarmers > 0 ? `⚠ ${stats.riskFarmers} at risk` : '✓ All clear', Icon: pct >= 80 ? DI.Trend : DI.TrendRed, accent: pct >= 80 ? '#f0fdf4' : '#fef2f2', trend: [], trendColor: '#16a34a', href: undefined },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f5f8ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Sticky topbar ────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Dashboard</h1>
          <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>EUDR Compliance Overview · {user.companyName}</p>
        </div>
        <button onClick={() => router.push('/shipments')}
          style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 2px 8px rgba(26,86,219,0.3)' }}>
          <DI.Plus /> Upload Farmers
        </button>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Hero banner ──────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(120deg, #0f1e3d 0%, #1a3a6e 55%, #1a56db 100%)', borderRadius: 16, padding: '22px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', boxShadow: '0 4px 20px rgba(26,86,219,0.25)' }}>
          <div>
            <p style={{ margin: '0 0 3px', fontSize: 11, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Welcome back</p>
            <h2 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{user.companyName || 'Your Company'}</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#bfdbfe' }}>
              {pct === 100 && stats.totalFarmers > 0
                ? `✓ ${stats.totalFarmers} farmers fully verified · Ready for EU filing`
                : stats.totalFarmers > 0
                ? `${stats.compliantFarmers} of ${stats.totalFarmers} farmers satellite-verified`
                : 'No farmers yet — upload your first CSV to start compliance tracking'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {[
              { label: 'Compliance', val: `${pct}%`, valColor: pct === 100 ? '#4ade80' : '#fbbf24', sub: `${stats.totalFarmers} farmers`, glassUrgent: false },
              { label: 'EUDR Deadline', val: `${Math.max(0, days)}`, valColor: urgent ? '#fbbf24' : '#4ade80', sub: 'days remaining', glassUrgent: urgent },
            ].map(b => (
              <div key={b.label} style={{ background: b.glassUrgent ? 'rgba(251,191,36,0.12)' : 'rgba(255,255,255,0.1)', border: `1px solid ${b.glassUrgent ? 'rgba(251,191,36,0.35)' : 'rgba(255,255,255,0.18)'}`, borderRadius: 12, padding: '12px 18px', textAlign: 'center', minWidth: 105, backdropFilter: 'blur(6px)' }}>
                <p style={{ margin: '0 0 3px', fontSize: 10, color: b.glassUrgent ? '#fde68a' : '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{b.label}</p>
                <p style={{ margin: '0 0 2px', fontSize: 26, fontWeight: 800, color: b.valColor, lineHeight: 1 }}>{b.val}</p>
                <p style={{ margin: 0, fontSize: 10, color: b.glassUrgent ? '#fde68a' : '#93c5fd' }}>{b.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── 4 KPI cards ──────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {KPI_CARDS.map(card => (
            <div key={card.label} onClick={() => card.href && router.push(card.href)}
              style={{ ...C, padding: '16px 18px', cursor: card.href ? 'pointer' : 'default', transition: 'all 0.15s' }}
              onMouseEnter={e => { if (card.href) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 8px 20px rgba(26,86,219,0.12)'; el.style.borderColor = '#bfdbfe'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; el.style.borderColor = '#e2e8f0'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div style={{ background: card.accent, borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <card.Icon />
                </div>
                {card.href && <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>}
              </div>
              <p style={{ margin: '0 0 1px', fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{card.val}</p>
              <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#374151' }}>{card.label}</p>
              <p style={{ margin: '0 0 8px', fontSize: 11, color: '#94a3b8' }}>{card.sub}</p>
              {card.trend.length > 0 && <Sparkline values={card.trend} color={card.trendColor} />}
            </div>
          ))}
        </div>

        {/* ── Middle row: Donut + Bar chart + Quick actions ─────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 14 }}>

          {/* Donut */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite verification</p>
              <span style={{ fontSize: 10, color: '#94a3b8', background: '#f1f5f9', padding: '2px 8px', borderRadius: 8, fontWeight: 600 }}>
                {stats.totalFarmers} farmers
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <DonutChart compliant={stats.compliantFarmers} risk={stats.riskFarmers} pending={stats.pendingFarmers} failed={stats.failedFarmers} total={stats.totalFarmers} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {[
                  { label: 'Compliant', val: stats.compliantFarmers, dot: '#22c55e', bg: '#dcfce7', tc: '#166534' },
                  { label: 'At risk',   val: stats.riskFarmers,      dot: '#f97316', bg: '#ffedd5', tc: '#9a3412' },
                  { label: 'Pending',   val: stats.pendingFarmers,   dot: '#94a3b8', bg: '#f1f5f9', tc: '#475569' },
                  { label: 'Failed',    val: stats.failedFarmers,    dot: '#ef4444', bg: '#fee2e2', tc: '#991b1b' },
                ].map(r => (
                  <div key={r.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: r.dot, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: '#64748b' }}>{r.label}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ background: r.bg, color: r.tc, padding: '1px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>{r.val}</span>
                      <span style={{ fontSize: 10, color: '#cbd5e1', minWidth: 26 }}>
                        {stats.totalFarmers > 0 ? `${Math.round((r.val / stats.totalFarmers) * 100)}%` : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bar chart */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipments — 6 months</p>
              <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>Monthly trend</span>
            </div>
            {busy
              ? <div style={{ height: 88, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />
              : <BarChart data={monthly} />
            }
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <div>
                <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>{stats.totalShipments}</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Total shipments</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#1a56db' }}>{stats.totalLandHa} ha</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Land area tracked</p>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Quick actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {[
                { emoji: '📤', label: 'Upload Farmers (CSV)', sub: 'Bulk import with satellite', href: '/shipments', primary: true },
                { emoji: '📦', label: 'New Shipment', sub: 'Create manually', href: '/shipments/new', primary: false },
                { emoji: '📋', label: 'Generate DDS', sub: 'EU TRACES NT filing', href: '/dds/new', primary: false },
                { emoji: '🛰️', label: 'Run Satellite Checks', sub: 'Verify all pending', href: '/farmers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 9, border: a.primary ? 'none' : '1px solid #e2e8f0', background: a.primary ? 'linear-gradient(135deg, #1a56db, #3b82f6)' : '#f8fafc', cursor: 'pointer', textAlign: 'left', transition: 'all 0.13s', boxShadow: a.primary ? '0 2px 10px rgba(26,86,219,0.25)' : 'none' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; if (!a.primary) { el.style.background = '#f1f5f9'; el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; } }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.background = a.primary ? 'linear-gradient(135deg, #1a56db, #3b82f6)' : '#f8fafc'; el.style.boxShadow = a.primary ? '0 2px 10px rgba(26,86,219,0.25)' : 'none'; }}
                >
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{a.emoji}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: a.primary ? '#fff' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#bfdbfe' : '#94a3b8' }}>{a.sub}</p>
                  </div>
                  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke={a.primary ? '#93c5fd' : '#cbd5e1'} strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom row: Compliance bars + Shipments table ─────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.7fr', gap: 14 }}>

          {/* Per-shipment compliance bars */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipment compliance</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all</button>
            </div>
            {busy ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1,2,3].map(i => <div key={i} style={{ height: 44, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />)}</div>
            ) : !recent.length ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 12 }}>No shipments yet</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {recent.slice(0, 4).map(s => {
                  const sc = s.compliance_score ?? 0;
                  const bc = sc >= 80 ? '#22c55e' : sc >= 50 ? '#f97316' : sc > 0 ? '#ef4444' : '#94a3b8';
                  return (
                    <div key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/shipments/${s.id}`)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', maxWidth: '68%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: s.compliance_score !== null && s.compliance_score !== undefined ? bc : '#94a3b8' }}>
                          {s.compliance_score !== null && s.compliance_score !== undefined ? `${s.compliance_score}%` : 'Pending'}
                        </span>
                      </div>
                      <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${sc}%`, background: bc, borderRadius: 99, transition: 'width 0.7s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>{s.destination_country} · {s.farmer_count} farmers</span>
                        {pill(s.status)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent shipments table */}
          <div style={{ ...C, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Recent shipments</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: '1px solid #bfdbfe', borderRadius: 7, padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
            </div>
            {busy ? (
              <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3].map(i => <div key={i} style={{ height: 44, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />)}</div>
            ) : !recent.length ? (
              <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 38, marginBottom: 8 }}>📦</div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No shipments yet</p>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 14px' }}>Upload your first CSV to start EUDR tracking</p>
                <button onClick={() => router.push('/shipments')} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Upload farmers →</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 55px 1fr 70px', padding: '8px 20px', background: '#fafafa', borderBottom: '1px solid #f1f5f9', gap: 8 }}>
                  {['Shipment', 'Destination', 'Farmers', 'Compliance', 'Status'].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                  ))}
                </div>
                {recent.map(s => {
                  const sc = s.compliance_score;
                  const bc = (sc ?? 0) >= 80 ? '#22c55e' : '#f97316';
                  return (
                    <div key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 55px 1fr 70px', padding: '11px 20px', gap: 8, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}
                    >
                      <div>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</p>
                        <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{s.product_type}</p>
                      </div>
                      <span style={{ fontSize: 12, color: '#475569' }}>{s.destination_country}</span>
                      <span style={{ fontSize: 12, color: '#475569', textAlign: 'center' }}>{s.farmer_count}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ flex: 1, height: 4, background: '#f1f5f9', borderRadius: 99 }}>
                          <div style={{ height: '100%', width: `${sc ?? 0}%`, background: bc, borderRadius: 99 }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', minWidth: 28, textAlign: 'right' }}>
                          {sc !== null && sc !== undefined ? `${sc}%` : '—'}
                        </span>
                      </div>
                      {pill(s.status)}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* ── Deadline strip ────────────────────────────────────────── */}
        {days > 0 && (
          <div style={{ background: urgent ? 'linear-gradient(135deg,#fffbeb,#fef3c7)' : 'linear-gradient(135deg,#eff6ff,#dbeafe)', border: `1px solid ${urgent ? '#fde68a' : '#bfdbfe'}`, borderRadius: 12, padding: '13px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 22 }}>{urgent ? '⚠️' : '🌍'}</span>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: urgent ? '#92400e' : '#1e3a5f' }}>
                  EUDR enforcement begins December 30, 2025 — {Math.max(0, days)} days left
                </p>
                <p style={{ margin: 0, fontSize: 11, color: urgent ? '#a16207' : '#2563eb' }}>
                  All coffee, cocoa &amp; soy EU shipments need a verified DDS with satellite-checked GPS
                </p>
              </div>
            </div>
            <button onClick={() => router.push('/dds/new')}
              style={{ background: urgent ? '#d97706' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,0.12)' }}>
              Generate DDS →
            </button>
          </div>
        )}

      </div>

      <style>{`
        @keyframes nx-spin  { to { transform: rotate(360deg); } }
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        * { box-sizing: border-box; }
        @media (max-width: 1200px) { .nx-kpi { grid-template-columns: repeat(2,1fr) !important; } }
        @media (max-width: 900px)  { .nx-mid,.nx-bot { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}
