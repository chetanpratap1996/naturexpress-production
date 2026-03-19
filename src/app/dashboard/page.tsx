'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Shipment } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Stats {
  totalShipments: number;
  totalFarmers: number;
  compliantFarmers: number;
  pendingFarmers: number;
  riskFarmers: number;
  failedFarmers: number;
  totalDDS: number;
  totalLandHa: number;
}

// ─── Donut Chart ─────────────────────────────────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: {
  compliant: number; risk: number; pending: number; failed: number; total: number;
}) {
  if (total === 0) return (
    <div style={{ width: 120, height: 120, borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>No data</span>
    </div>
  );

  const pct = (n: number) => (n / total) * 100;
  const c = pct(compliant), r = pct(risk), p = pct(pending), f = pct(failed);
  
  // SVG donut — circumference of r=45 circle = 282.7
  const circ = 282.7;
  const segments = [
    { val: c, color: '#22c55e' },
    { val: r, color: '#f97316' },
    { val: p, color: '#94a3b8' },
    { val: f, color: '#ef4444' },
  ];
  let offset = 0;
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;

  return (
    <div style={{ position: 'relative', width: 120, height: 120 }}>
      <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="60" cy="60" r="45" fill="none" stroke="#f1f5f9" strokeWidth="14" />
        {segments.map((seg, i) => {
          const len = (seg.val / 100) * circ;
          const el = (
            <circle key={i} cx="60" cy="60" r="45" fill="none"
              stroke={seg.color} strokeWidth="14"
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 20, fontWeight: 800, color: score === 100 ? '#16a34a' : score > 70 ? '#d97706' : '#dc2626', lineHeight: 1 }}>{score}%</span>
        <span style={{ fontSize: 9, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>compliant</span>
      </div>
    </div>
  );
}

// ─── Mini Sparkline ───────────────────────────────────────────────────────────
function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.length || values.every(v => v === 0)) {
    return <div style={{ height: 32, display: 'flex', alignItems: 'center' }}><span style={{ fontSize: 11, color: '#94a3b8' }}>No trend data yet</span></div>;
  }
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${32 - (v / max) * 28}`).join(' ');
  return (
    <svg width="100%" height="32" viewBox={`0 0 100 32`} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={`0,32 ${pts} 100,32`} fill={`${color}15`} stroke="none" />
    </svg>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments, logout } = useApp();

  const [stats, setStats] = useState<Stats>({
    totalShipments: 0, totalFarmers: 0, compliantFarmers: 0,
    pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0,
    totalDDS: 0, totalLandHa: 0,
  });
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);
  const [shipmentTrend, setShipmentTrend] = useState<number[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const loadStats = useCallback(async () => {
    if (!user?.id) return;
    setStatsLoading(true);
    try {
      const [farmersRes, ddsRes, shipmentsRes, trendRes] = await Promise.all([
        supabase.from('shipment_farmers')
          .select('satellite_status, land_area_hectares')
          .eq('user_id', user.id).is('deleted_at', null),
        supabase.from('dds_submissions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id).is('deleted_at', null),
        supabase.from('shipments')
          .select('*').eq('user_id', user.id)
          .is('deleted_at', null)
          .order('created_at', { ascending: false }).limit(5),
        supabase.from('shipments')
          .select('created_at').eq('user_id', user.id)
          .is('deleted_at', null)
          .order('created_at', { ascending: true }),
      ]);

      const farmers = farmersRes.data ?? [];
      const totalLandHa = farmers.reduce((s, f) => s + (Number(f.land_area_hectares) || 0), 0);

      setStats({
        totalShipments: shipments.length,
        totalFarmers: farmers.length,
        compliantFarmers: farmers.filter(f => f.satellite_status === 'compliant').length,
        pendingFarmers: farmers.filter(f => f.satellite_status === 'pending').length,
        riskFarmers: farmers.filter(f => f.satellite_status === 'risk').length,
        failedFarmers: farmers.filter(f => f.satellite_status === 'failed').length,
        totalDDS: ddsRes.count ?? 0,
        totalLandHa: Math.round(totalLandHa * 10) / 10,
      });

      setRecentShipments((shipmentsRes.data ?? []) as Shipment[]);

      // Build 7-day trend
      const trend: number[] = Array(7).fill(0);
      const now = Date.now();
      (trendRes.data ?? []).forEach(s => {
        const daysAgo = Math.floor((now - new Date(s.created_at).getTime()) / 86400000);
        if (daysAgo < 7) trend[6 - daysAgo]++;
      });
      setShipmentTrend(trend);
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { loadStats(); }, [loadStats]);

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f7f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ color: '#64748b', fontSize: 13 }}>Loading your dashboard…</p>
      </div>
    </div>
  );

  if (!user) return null;

  const compliancePct = stats.totalFarmers > 0 ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100) : 0;
  const daysToDeadline = Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000);
  const deadlineUrgent = daysToDeadline < 90;

  const statusColor: Record<string, { bg: string; text: string }> = {
    draft:      { bg: '#f1f5f9', text: '#64748b' },
    processing: { bg: '#dbeafe', text: '#1d4ed8' },
    completed:  { bg: '#dcfce7', text: '#166534' },
    paid:       { bg: '#ede9fe', text: '#7c3aed' },
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f9f9', fontFamily: "'Inter', 'DM Sans', system-ui, sans-serif" }}>

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 28px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Dashboard</h1>
          <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>EUDR Compliance Overview</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/shipments')} style={{ background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            + Upload Farmers
          </button>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg, #1a56db, #0ea5e9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
            title={user.companyName || user.email}
          >
            {(user.companyName || user.email || 'U').charAt(0).toUpperCase()}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Deadline + welcome banner ────────────────────────────────── */}
        <div style={{ background: 'linear-gradient(120deg, #0f172a 0%, #1e3a5f 60%, #1a56db 100%)', borderRadius: 16, padding: '24px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', boxShadow: '0 4px 24px rgba(26,86,219,0.2)' }}>
          <div>
            <p style={{ margin: '0 0 4px', fontSize: 12, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Welcome back</p>
            <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>{user.companyName || 'Your Company'}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: compliancePct === 100 ? '#4ade80' : '#fbbf24', flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: 13, color: '#bfdbfe' }}>
                {compliancePct === 100
                  ? `${stats.totalFarmers} farmers fully verified · Ready for EU filing`
                  : `${stats.compliantFarmers} of ${stats.totalFarmers} farmers verified`}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, padding: '14px 20px', textAlign: 'center', minWidth: 110, backdropFilter: 'blur(8px)' }}>
              <p style={{ margin: '0 0 4px', fontSize: 10, color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Compliance</p>
              <p style={{ margin: '0 0 2px', fontSize: 26, fontWeight: 800, color: compliancePct === 100 ? '#4ade80' : '#fbbf24', lineHeight: 1 }}>{compliancePct}%</p>
              <p style={{ margin: 0, fontSize: 10, color: '#93c5fd' }}>{stats.totalFarmers} farmers</p>
            </div>
            <div style={{ background: deadlineUrgent ? 'rgba(251,191,36,0.15)' : 'rgba(255,255,255,0.08)', border: `1px solid ${deadlineUrgent ? 'rgba(251,191,36,0.4)' : 'rgba(255,255,255,0.15)'}`, borderRadius: 12, padding: '14px 20px', textAlign: 'center', minWidth: 110, backdropFilter: 'blur(8px)' }}>
              <p style={{ margin: '0 0 4px', fontSize: 10, color: deadlineUrgent ? '#fde68a' : '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.08em' }}>EUDR Deadline</p>
              <p style={{ margin: '0 0 2px', fontSize: 26, fontWeight: 800, color: deadlineUrgent ? '#fbbf24' : '#4ade80', lineHeight: 1 }}>{Math.max(0, daysToDeadline)}</p>
              <p style={{ margin: 0, fontSize: 10, color: deadlineUrgent ? '#fde68a' : '#93c5fd' }}>days left</p>
            </div>
          </div>
        </div>

        {/* ── 4 KPI cards ──────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
          {[
            {
              label: 'Total Shipments', value: statsLoading ? '—' : stats.totalShipments,
              sub: 'Active exports', icon: '📦', trend: shipmentTrend,
              trendColor: '#1a56db', accent: '#eff6ff', onClick: () => router.push('/shipments/list'),
            },
            {
              label: 'Farmers Registered', value: statsLoading ? '—' : stats.totalFarmers,
              sub: `${stats.totalLandHa} ha total`, icon: '🌱', trend: [],
              trendColor: '#16a34a', accent: '#f0fdf4', onClick: () => router.push('/farmers'),
            },
            {
              label: 'DDS Submitted', value: statsLoading ? '—' : stats.totalDDS,
              sub: 'EU filings', icon: '📋', trend: [],
              trendColor: '#7c3aed', accent: '#faf5ff', onClick: () => router.push('/dds'),
            },
            {
              label: 'Compliance Rate', value: statsLoading ? '—' : `${compliancePct}%`,
              sub: stats.riskFarmers > 0 ? `⚠ ${stats.riskFarmers} at risk` : '✓ All clear',
              icon: '🛰️', trend: [],
              trendColor: compliancePct >= 80 ? '#16a34a' : '#dc2626',
              accent: compliancePct >= 80 ? '#f0fdf4' : '#fef2f2', onClick: undefined,
            },
          ].map(card => (
            <div key={card.label}
              onClick={card.onClick}
              style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 20px', cursor: card.onClick ? 'pointer' : 'default', transition: 'all 0.15s', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: 8 }}
              onMouseEnter={e => { if (card.onClick) { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 8px 20px rgba(0,0,0,0.1)'; el.style.borderColor = '#bfdbfe'; } }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ''; el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; el.style.borderColor = '#e2e8f0'; }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ background: card.accent, borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{card.icon}</div>
                {card.onClick && <span style={{ fontSize: 16, color: '#cbd5e1' }}>›</span>}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{card.value}</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, fontWeight: 600, color: '#475569' }}>{card.label}</p>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#94a3b8' }}>{card.sub}</p>
              </div>
              {card.trend.length > 0 && (
                <div style={{ marginTop: 4 }}>
                  <Sparkline values={card.trend} color={card.trendColor} />
                  <p style={{ margin: '2px 0 0', fontSize: 10, color: '#94a3b8' }}>Last 7 days</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ── Compliance donut + status breakdown + quick actions ───────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>

          {/* Donut + breakdown */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '20px 22px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <p style={{ margin: '0 0 16px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Satellite verification</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <DonutChart
                compliant={stats.compliantFarmers} risk={stats.riskFarmers}
                pending={stats.pendingFarmers} failed={stats.failedFarmers}
                total={stats.totalFarmers}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'Compliant', value: stats.compliantFarmers, color: '#22c55e', bg: '#dcfce7' },
                  { label: 'At risk', value: stats.riskFarmers, color: '#f97316', bg: '#ffedd5' },
                  { label: 'Pending', value: stats.pendingFarmers, color: '#94a3b8', bg: '#f1f5f9' },
                  { label: 'Failed', value: stats.failedFarmers, color: '#ef4444', bg: '#fee2e2' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: row.color, flexShrink: 0 }} />
                      <span style={{ fontSize: 12, color: '#64748b' }}>{row.label}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ background: row.bg, color: row.color, padding: '1px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700 }}>{row.value}</span>
                      <span style={{ fontSize: 10, color: '#cbd5e1' }}>{stats.totalFarmers > 0 ? Math.round((row.value / stats.totalFarmers) * 100) : 0}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Compliance progress bars by shipment */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '20px 22px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Shipment compliance</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all</button>
            </div>
            {recentShipments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#94a3b8', fontSize: 12 }}>No shipments yet</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {recentShipments.slice(0, 4).map(s => {
                  const score = s.compliance_score ?? 0;
                  const barColor = score >= 80 ? '#22c55e' : score >= 50 ? '#f97316' : '#ef4444';
                  return (
                    <div key={s.id} style={{ cursor: 'pointer' }} onClick={() => router.push(`/shipments/${s.id}`)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>{s.shipment_name}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: barColor }}>{s.compliance_score !== null && s.compliance_score !== undefined ? `${s.compliance_score}%` : 'Pending'}</span>
                      </div>
                      <div style={{ height: 6, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${score}%`, background: barColor, borderRadius: 99, transition: 'width 0.6s ease' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}>{s.destination_country} · {s.farmer_count} farmers</span>
                        <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: (statusColor[s.status] ?? statusColor.draft).bg, color: (statusColor[s.status] ?? statusColor.draft).text, fontWeight: 600 }}>{s.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '20px 22px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Quick actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: '📤', label: 'Upload Farmers (CSV)', sub: 'Bulk import with satellite check', href: '/shipments', primary: true },
                { icon: '📦', label: 'New Shipment', sub: 'Create manually', href: '/shipments/new', primary: false },
                { icon: '📋', label: 'Generate DDS', sub: 'EU TRACES NT filing', href: '/dds/new', primary: false },
                { icon: '🤝', label: 'Add Supplier', sub: 'Supplier contacts', href: '/suppliers', primary: false },
              ].map(a => (
                <button key={a.href} onClick={() => router.push(a.href)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 10, border: a.primary ? 'none' : '1px solid #e2e8f0', background: a.primary ? '#1a56db' : '#f8fafc', cursor: 'pointer', textAlign: 'left', transition: 'all 0.12s' }}
                  onMouseEnter={e => { const el = e.currentTarget; el.style.transform = 'translateX(2px)'; el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'; }}
                  onMouseLeave={e => { const el = e.currentTarget; el.style.transform = ''; el.style.boxShadow = ''; }}
                >
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{a.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: a.primary ? '#fff' : '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, color: a.primary ? '#bfdbfe' : '#94a3b8' }}>{a.sub}</p>
                  </div>
                  <span style={{ color: a.primary ? '#93c5fd' : '#cbd5e1', fontSize: 14 }}>›</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Recent shipments table ────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Recent shipments</p>
            <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 12, color: '#1a56db', background: 'none', border: '1px solid #bfdbfe', borderRadius: 7, padding: '4px 12px', cursor: 'pointer', fontWeight: 600 }}>
              View all →
            </button>
          </div>

          {statsLoading ? (
            <div style={{ padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 44, background: '#f8fafc', borderRadius: 8, animation: 'pulse 1.5s infinite' }} />)}
            </div>
          ) : !recentShipments.length ? (
            <div style={{ padding: '40px 22px', textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 10 }}>📦</div>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', margin: '0 0 4px' }}>No shipments yet</p>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 16px' }}>Upload your first batch of farmers to start EUDR compliance</p>
              <button onClick={() => router.push('/shipments')} style={{ background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                Upload farmers →
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px 80px', padding: '10px 22px', borderBottom: '1px solid #f8fafc', gap: 12 }}>
                {['Shipment', 'Destination', 'Farmers', 'Compliance', 'Status', ''].map(h => (
                  <span key={h} style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                ))}
              </div>
              {recentShipments.map(s => {
                const sc = statusColor[s.status] ?? statusColor.draft;
                const score = s.compliance_score;
                return (
                  <div key={s.id}
                    onClick={() => router.push(`/shipments/${s.id}`)}
                    style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px 80px', padding: '12px 22px', gap: 12, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}
                  >
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{s.shipment_name}</p>
                      <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>{s.product_type}</p>
                    </div>
                    <span style={{ fontSize: 13, color: '#475569' }}>{s.destination_country}</span>
                    <span style={{ fontSize: 13, color: '#475569' }}>{s.farmer_count}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, height: 5, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${score ?? 0}%`, background: (score ?? 0) >= 80 ? '#22c55e' : '#f97316', borderRadius: 99 }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', minWidth: 32, textAlign: 'right' }}>
                        {score !== null && score !== undefined ? `${score}%` : '—'}
                      </span>
                    </div>
                    <span style={{ display: 'inline-flex', padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: sc.bg, color: sc.text, justifySelf: 'start' }}>{s.status}</span>
                    <span style={{ fontSize: 13, color: '#94a3b8', justifySelf: 'end' }}>
                      {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* ── EUDR deadline alert ───────────────────────────────────────── */}
        {daysToDeadline > 0 && (
          <div style={{ background: deadlineUrgent ? 'linear-gradient(135deg, #fffbeb, #fef3c7)' : 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: `1px solid ${deadlineUrgent ? '#fde68a' : '#bbf7d0'}`, borderRadius: 12, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 22 }}>{deadlineUrgent ? '⚠️' : '✅'}</span>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: deadlineUrgent ? '#92400e' : '#14532d' }}>
                  EUDR enforcement begins December 30, 2025 — {daysToDeadline} days left
                </p>
                <p style={{ margin: 0, fontSize: 12, color: deadlineUrgent ? '#a16207' : '#166534' }}>
                  All coffee, cocoa, and soy EU shipments need a verified DDS with satellite-checked farm GPS
                </p>
              </div>
            </div>
            <button onClick={() => router.push('/dds/new')} style={{ background: deadlineUrgent ? '#d97706' : '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              Generate DDS now →
            </button>
          </div>
        )}

      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.5 } }
        * { box-sizing: border-box; }
        @media (max-width: 1024px) {
          .grid-4 { grid-template-columns: repeat(2,1fr) !important; }
          .grid-3 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
