'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Shipment } from '@/types';

interface Stats {
  totalShipments: number; totalFarmers: number; compliantFarmers: number;
  pendingFarmers: number; riskFarmers: number; failedFarmers: number;
  totalDDS: number; totalLandHa: number;
}

// ── SVG Donut Chart ───────────────────────────────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: {
  compliant: number; risk: number; pending: number; failed: number; total: number;
}) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 40; // r=40
  if (total === 0) return (
    <div style={{ width: 130, height: 130, borderRadius: '50%', background: '#f1f5f9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>No data</span>
    </div>
  );
  const segs = [
    { val: compliant, color: '#22c55e' },
    { val: risk,      color: '#f97316' },
    { val: pending,   color: '#94a3b8' },
    { val: failed,    color: '#ef4444' },
  ];
  let offset = 0;
  return (
    <div style={{ position: 'relative', width: 130, height: 130, flexShrink: 0 }}>
      <svg width="130" height="130" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="12"/>
        {segs.map((seg, i) => {
          const len = (seg.val / total) * circ;
          const el = <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={seg.color} strokeWidth="12" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-offset} strokeLinecap="butt"/>;
          offset += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: score === 100 ? '#16a34a' : score >= 70 ? '#d97706' : '#dc2626', lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>compliant</span>
      </div>
    </div>
  );
}

// ── Sparkline ─────────────────────────────────────────────────────────────────
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.length || values.every(v => v === 0)) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${34 - (v / max) * 28}`).join(' ');
  return (
    <svg width="100%" height="34" viewBox="0 0 100 34" preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <polyline points={`0,34 ${pts} 100,34`} fill={`url(#sg-${color.replace('#','')})`} stroke="none"/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ── Bar Chart (monthly shipments) ─────────────────────────────────────────────
function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 72, padding: '0 4px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', borderRadius: '4px 4px 0 0', background: d.value > 0 ? 'linear-gradient(180deg, #16a34a, #4ade80)' : '#e2e8f0', height: `${Math.max((d.value / max) * 56, d.value > 0 ? 8 : 2)}px`, transition: 'height 0.5s ease', boxShadow: d.value > 0 ? '0 2px 6px rgba(22,163,74,0.25)' : 'none' }} />
          <span style={{ fontSize: 9, color: '#94a3b8', whiteSpace: 'nowrap' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments, logout } = useApp();

  const [stats, setStats] = useState<Stats>({ totalShipments: 0, totalFarmers: 0, compliantFarmers: 0, pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0, totalDDS: 0, totalLandHa: 0 });
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthlyData, setMonthlyData] = useState<{ label: string; value: number }[]>([]);
  const [loading2, setLoading2] = useState(true);

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);

  const loadStats = useCallback(async () => {
    if (!user?.id) return;
    setLoading2(true);
    try {
      const [farmersRes, ddsRes, shipmentsRes, allShipRes] = await Promise.all([
        supabase.from('shipment_farmers').select('satellite_status, land_area_hectares').eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions').select('id', { count: 'exact', head: true }).eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments').select('*').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false }).limit(5),
        supabase.from('shipments').select('created_at').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: true }),
      ]);

      const farmers = farmersRes.data ?? [];
      setStats({
        totalShipments: shipments.length,
        totalFarmers: farmers.length,
        compliantFarmers: farmers.filter(f => f.satellite_status === 'compliant').length,
        pendingFarmers: farmers.filter(f => f.satellite_status === 'pending').length,
        riskFarmers: farmers.filter(f => f.satellite_status === 'risk').length,
        failedFarmers: farmers.filter(f => f.satellite_status === 'failed').length,
        totalDDS: ddsRes.count ?? 0,
        totalLandHa: Math.round(farmers.reduce((s, f) => s + (Number(f.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecentShipments((shipmentsRes.data ?? []) as Shipment[]);

      // 7-day sparkline
      const trend = Array(7).fill(0);
      const now = Date.now();
      (allShipRes.data ?? []).forEach(s => {
        const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000);
        if (d < 7) trend[6 - d]++;
      });
      setWeekTrend(trend);

      // 6-month bar chart
      const months: Record<string, number> = {};
      const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const currentMonth = new Date().getMonth();
      for (let i = 5; i >= 0; i--) {
        const m = (currentMonth - i + 12) % 12;
        months[monthLabels[m]] = 0;
      }
      (allShipRes.data ?? []).forEach(s => {
        const d = new Date(s.created_at);
        const diffMonths = (new Date().getFullYear() - d.getFullYear()) * 12 + new Date().getMonth() - d.getMonth();
        if (diffMonths >= 0 && diffMonths < 6) {
          const lbl = monthLabels[d.getMonth()];
          if (lbl in months) months[lbl]++;
        }
      });
      setMonthlyData(Object.entries(months).map(([label, value]) => ({ label, value })));
    } catch (e) { console.error(e); }
    finally { setLoading2(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { loadStats(); }, [loadStats]);

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f9f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 38, height: 38, border: '3px solid #dcfce7', borderTopColor: '#16a34a', borderRadius: '50%', animation: 'nx-spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#6b7280', fontSize: 13 }}>Loading dashboard…</p>
      </div>
    </div>
  );
  if (!user) return null;

  const compliancePct = stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0;
  const daysToDeadline = Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000);
  const urgent = daysToDeadline < 90;

  const statusPill = (s: string) => {
    const map: Record<string, { bg: string; color: string }> = {
      draft:      { bg: '#f1f5f9', color: '#64748b' },
      processing: { bg: '#dbeafe', color: '#1d4ed8' },
      completed:  { bg: '#dcfce7', color: '#166534' },
      paid:       { bg: '#ede9fe', color: '#7c3aed' },
    };
    const c = map[s] ?? map.draft;
    return <span style={{ padding: '2px 9px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: c.bg, color: c.color }}>{s}</span>;
  };

  // Card base style
  const card = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f9f9', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Topbar ─────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Dashboard</h1>
          <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>EUDR Compliance Overview · {user.companyName}</p>
        </div>
        <button onClick={() => router.push('/shipments')}
          style={{ background: 'linear-gradient(135deg, #15803d, #16a34a)', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 2px 8px rgba(22,163,74,0.3)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Upload Farmers
        </button>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Hero banner ─────────────────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(120deg, #0f172a 0%, #14532d 55%, #15803d 100%)', borderRadius: 16, padding: '22px 26px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', boxShadow: '0 4px 20px rgba(21,128,61,0.25)' }}>
          <div>
            <p style={{ margin: '0 0 3px', fontSize: 11, color: '#86efac', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Welcome back</p>
            <h2 style={{ margin: '0 0 5px', fontSize: 21, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{user.companyName || 'Your Company'}</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#bbf7d0' }}>
              {compliancePct === 100 && stats.totalFarmers > 0
                ? `✓ ${stats.totalFarmers} farmers fully verified · Ready for EU filing`
                : stats.totalFarmers > 0
                ? `${stats.compliantFarmers} of ${stats.totalFarmers} farmers verified`
                : 'No farmers registered yet — upload your first CSV'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {[
              { label: 'Compliance', val: `${compliancePct}%`, color: compliancePct === 100 ? '#4ade80' : '#fbbf24', sub: `${stats.totalFarmers} farmers` },
              { label: 'EUDR Deadline', val: Math.max(0, daysToDeadline), color: urgent ? '#fbbf24' : '#4ade80', sub: 'days left', urgent },
            ].map(b => (
              <div key={b.label} style={{ background: b.urgent ? 'rgba(251,191,36,0.12)' : 'rgba(255,255,255,0.08)', border: `1px solid ${b.urgent ? 'rgba(251,191,36,0.3)' : 'rgba(255,255,255,0.15)'}`, borderRadius: 11, padding: '12px 18px', textAlign: 'center', minWidth: 100 }}>
                <p style={{ margin: '0 0 3px', fontSize: 10, color: b.urgent ? '#fde68a' : '#86efac', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{b.label}</p>
                <p style={{ margin: '0 0 2px', fontSize: 24, fontWeight: 800, color: b.color, lineHeight: 1 }}>{b.val}</p>
                <p style={{ margin: 0, fontSize: 10, color: b.urgent ? '#fde68a' : '#86efac' }}>{b.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── 4 KPI cards ─────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[
            { label: 'Total Shipments', val: loading2 ? '—' : stats.totalShipments, sub: 'Active exports', icon: '📦', color: '#2563eb', bg: '#eff6ff', trend: weekTrend, trendColor: '#2563eb', href: '/shipments/list' },
            { label: 'Farmers Registered', val: loading2 ? '—' : stats.totalFarmers, sub: `${stats.totalLandHa} ha land`, icon: '🌱', color: '#16a34a', bg: '#f0fdf4', trend: [], trendColor: '#16a34a', href: '/farmers' },
            { label: 'DDS Submitted', val: loading2 ? '—' : stats.totalDDS, sub: 'EU filings', icon: '📋', color: '#7c3aed', bg: '#faf5ff', trend: [], trendColor: '#7c3aed', href: '/dds' },
            { label: 'Compliance Rate', val: loading2 ? '—' : `${compliancePct}%`, sub: stats.riskFarmers > 0 ? `⚠ ${stats.riskFarmers} at risk` : '✓ All clear', icon: '🛰️', color: compliancePct >= 80 ? '#16a34a' : '#dc2626', bg: compliancePct >= 80 ? '#f0fdf4' : '#fef2f2', trend: [], trendColor: '#16a34a', href: undefined },
          ].map(c => (
            <div key={c.label} onClick={() => c.href && router.push(c.href)}
              style={{ ...card, padding: '16px 18px', cursor: c.href ? 'pointer' : 'default', transition: 'all 0.15s' }}
              onMouseEnter={e => { if (c.href) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 6px 18px rgba(0,0,0,0.1)'; el.style.borderColor = '#bbf7d0'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; el.style.borderColor = '#e2e8f0'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div style={{ background: c.bg, borderRadius: 10, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{c.icon}</div>
                {c.href && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>}
              </div>
              <p style={{ margin: '0 0 1px', fontSize: 26, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{c.val}</p>
              <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#374151' }}>{c.label}</p>
              <p style={{ margin: '0 0 8px', fontSize: 11, color: '#94a3b8' }}>{c.sub}</p>
              {c.trend.length > 0 && <Sparkline values={c.trend} color={c.trendColor} />}
            </div>
          ))}
        </div>

        {/* ── Row: Donut + Bar chart + Quick actions ─────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 14 }}>

          {/* Donut - satellite verification */}
          <div style={{ ...card, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite verification</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <DonutChart compliant={stats.compliantFarmers} risk={stats.riskFarmers} pending={stats.pendingFarmers} failed={stats.failedFarmers} total={stats.totalFarmers} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                {[
                  { label: 'Compliant', val: stats.compliantFarmers, color: '#22c55e', bg: '#dcfce7' },
                  { label: 'At risk',   val: stats.riskFarmers,      color: '#f97316', bg: '#ffedd5' },
                  { label: 'Pending',   val: stats.pendingFarmers,   color: '#94a3b8', bg: '#f1f5f9' },
                  { label: 'Failed',    val: stats.failedFarmers,    color: '#ef4444', bg: '#fee2e2' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: row.color, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, color: '#64748b' }}>{row.label}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ background: row.bg, color: row.color, padding: '1px 7px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>{row.val}</span>
                      <span style={{ fontSize: 10, color: '#cbd5e1', minWidth: 24 }}>{stats.totalFarmers > 0 ? `${Math.round((row.val / stats.totalFarmers) * 100)}%` : '—'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bar chart - shipments by month */}
          <div style={{ ...card, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipments (6 months)</p>
              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>Monthly</span>
            </div>
            {loading2 ? (
              <div style={{ height: 88, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />
            ) : (
              <BarChart data={monthlyData} />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <div>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>{stats.totalShipments}</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Total shipments</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#16a34a' }}>{stats.totalLandHa} ha</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>Land area tracked</p>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div style={{ ...card, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Quick actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {[
                { icon: '📤', label: 'Upload Farmers (CSV)', sub: 'Bulk import', href: '/shipments', primary: true },
                { icon: '📦', label: 'New Shipment', sub: 'Create manually', href: '/shipments/new', primary: false },
                { icon: '📋', label: 'Generate DDS', sub: 'EU TRACES NT', href: '/dds/new', primary: false },
                { icon: '🤝', label: 'Add Supplier', sub: 'Contacts', href: '/suppliers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 11px', borderRadius: 9, border: a.primary ? 'none' : '1px solid #e2e8f0', background: a.primary ? 'linear-gradient(135deg, #15803d, #16a34a)' : '#f8fafc', cursor: 'pointer', textAlign: 'left', transition: 'all 0.12s', boxShadow: a.primary ? '0 2px 8px rgba(22,163,74,0.2)' : 'none' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; if (!a.primary) el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.07)'; }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.boxShadow = a.primary ? '0 2px 8px rgba(22,163,74,0.2)' : 'none'; }}
                >
                  <span style={{ fontSize: 15 }}>{a.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: a.primary ? '#fff' : '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#bbf7d0' : '#94a3b8' }}>{a.sub}</p>
                  </div>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={a.primary ? '#86efac' : '#cbd5e1'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Row: Shipment compliance bars + Recent shipments table ─── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 14 }}>

          {/* Compliance by shipment */}
          <div style={{ ...card, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipment compliance</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#16a34a', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all</button>
            </div>
            {loading2 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[1,2,3].map(i => <div key={i} style={{ height: 40, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />)}
              </div>
            ) : !recentShipments.length ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#94a3b8', fontSize: 12 }}>No shipments yet</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentShipments.slice(0, 4).map(s => {
                  const score = s.compliance_score ?? 0;
                  const barColor = score >= 80 ? '#22c55e' : score >= 50 ? '#f97316' : '#ef4444';
                  return (
                    <div key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/shipments/${s.id}`)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: s.compliance_score !== null && s.compliance_score !== undefined ? barColor : '#94a3b8' }}>
                          {s.compliance_score !== null && s.compliance_score !== undefined ? `${s.compliance_score}%` : 'Pending'}
                        </span>
                      </div>
                      <div style={{ height: 5, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${score}%`, background: barColor, borderRadius: 99, transition: 'width 0.7s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>{s.destination_country} · {s.farmer_count} farmers</span>
                        {statusPill(s.status)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent shipments table */}
          <div style={{ ...card, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Recent shipments</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#16a34a', background: 'none', border: '1px solid #bbf7d0', borderRadius: 7, padding: '3px 10px', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
            </div>

            {loading2 ? (
              <div style={{ padding: '14px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[1,2,3].map(i => <div key={i} style={{ height: 40, background: '#f8fafc', borderRadius: 8, animation: 'nx-pulse 1.5s infinite' }} />)}
              </div>
            ) : !recentShipments.length ? (
              <div style={{ padding: '32px 20px', textAlign: 'center' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>📦</div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>No shipments yet</p>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 14px' }}>Upload your first CSV to start EUDR compliance tracking</p>
                <button onClick={() => router.push('/shipments')} style={{ background: 'linear-gradient(135deg, #15803d, #16a34a)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                  Upload farmers →
                </button>
              </div>
            ) : (
              <>
                {/* Table header */}
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 60px 1fr 70px', padding: '8px 20px', gap: 8, background: '#fafafa', borderBottom: '1px solid #f1f5f9' }}>
                  {['Shipment', 'Destination', 'Farmers', 'Compliance', 'Status'].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</span>
                  ))}
                </div>
                {recentShipments.map(s => {
                  const score = s.compliance_score;
                  const barColor = (score ?? 0) >= 80 ? '#22c55e' : '#f97316';
                  return (
                    <div key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 60px 1fr 70px', padding: '11px 20px', gap: 8, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s' }}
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
                          <div style={{ height: '100%', width: `${score ?? 0}%`, background: barColor, borderRadius: 99 }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', minWidth: 28, textAlign: 'right' }}>{score !== null && score !== undefined ? `${score}%` : '—'}</span>
                      </div>
                      {statusPill(s.status)}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* ── EUDR deadline strip ─────────────────────────────────────── */}
        <div style={{ background: urgent ? 'linear-gradient(135deg, #fffbeb, #fef3c7)' : 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: `1px solid ${urgent ? '#fde68a' : '#86efac'}`, borderRadius: 11, padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>{urgent ? '⚠️' : '✅'}</span>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: urgent ? '#92400e' : '#14532d' }}>
                EUDR enforcement begins December 30, 2025 — {Math.max(0, daysToDeadline)} days remaining
              </p>
              <p style={{ margin: 0, fontSize: 11, color: urgent ? '#a16207' : '#166534' }}>
                All coffee, cocoa &amp; soy EU shipments need a verified DDS with satellite-checked GPS
              </p>
            </div>
          </div>
          <button onClick={() => router.push('/dds/new')}
            style={{ background: urgent ? '#d97706' : '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.12)' }}>
            Generate DDS now →
          </button>
        </div>

      </div>

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        * { box-sizing: border-box; }
        @media (max-width: 1200px) {
          .nx-kpi-grid { grid-template-columns: repeat(2,1fr) !important; }
        }
        @media (max-width: 900px) {
          .nx-mid-grid { grid-template-columns: 1fr !important; }
          .nx-bot-grid  { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
