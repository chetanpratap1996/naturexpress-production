'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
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

// ─── SVG Icons (Combined & Refined) ──────────────────────────────────────────
const DI = {
  Ship: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20M6 20l1-8h10l1 8M8 12V7h8v5"/><path d="M12 7V4M10 4h4"/></svg>,
  Leaf: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/></svg>,
  Globe: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#7c3aed" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  Trend: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  TrendRed: () => <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>,
  Check: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  Plus: () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  ArrowRight: () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>,
};

// ─── Visual Components (Full Preservation) ──────────────────────────────────
function DonutChart({ compliant, risk, pending, failed, total }: any) {
  const score = total > 0 ? Math.round((compliant / total) * 100) : 0;
  const circ = 2 * Math.PI * 40;
  const segs = [{ val: compliant, color: '#22c55e' }, { val: risk, color: '#f97316' }, { val: pending, color: '#94a3b8' }, { val: failed, color: '#ef4444' }];
  let off = 0;
  const scoreColor = score === 100 ? '#16a34a' : score >= 70 ? '#d97706' : '#dc2626';
  return (
    <div style={{ position: 'relative', width: 130, height: 130, flexShrink: 0 }}>
      <svg width="130" height="130" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r="40" fill="none" stroke="#f1f5f9" strokeWidth="13"/>
        {segs.map((s, i) => {
          const len = total > 0 ? (s.val / total) * circ : 0;
          const el = <circle key={i} cx="50" cy="50" r="40" fill="none" stroke={s.color} strokeWidth="13" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-off} strokeLinecap="butt"/>;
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

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.length || values.every(v => v === 0)) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${34 - (v / max) * 28}`).join(' ');
  return (
    <svg width="100%" height="34" viewBox="0 0 100 34" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 72, padding: '0 2px' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
          <div style={{ width: '100%', borderRadius: '3px 3px 0 0', background: d.value > 0 ? 'linear-gradient(180deg, #1a56db 0%, #3b82f6 100%)' : '#e2e8f0', height: `${Math.max((d.value / max) * 58, d.value > 0 ? 6 : 2)}px` }} />
          <span style={{ fontSize: 9, color: '#94a3b8' }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Dashboard Page ─────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments } = useApp();
  const [stats, setStats] = useState<Stats>({ totalShipments: 0, totalFarmers: 0, compliantFarmers: 0, pendingFarmers: 0, riskFarmers: 0, failedFarmers: 0, totalDDS: 0, totalLandHa: 0 });
  const [recent, setRecent] = useState<Shipment[]>([]);
  const [weekTrend, setWeekTrend] = useState<number[]>(Array(7).fill(0));
  const [monthly, setMonthly] = useState<{ label: string; value: number }[]>([]);
  const [busy, setBusy] = useState(true);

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
        totalShipments: shipments.length, totalFarmers: f.length, compliantFarmers: f.filter(x => x.satellite_status === 'compliant').length,
        pendingFarmers: f.filter(x => x.satellite_status === 'pending').length, riskFarmers: f.filter(x => x.satellite_status === 'risk').length,
        failedFarmers: f.filter(x => x.satellite_status === 'failed').length, totalDDS: dRes.count ?? 0,
        totalLandHa: Math.round(f.reduce((s, x) => s + (Number(x.land_area_hectares) || 0), 0) * 10) / 10,
      });
      setRecent((sRes.data ?? []) as Shipment[]);

      const trend = Array(7).fill(0);
      const now = Date.now();
      (allS.data ?? []).forEach(s => {
        const d = Math.floor((now - new Date(s.created_at).getTime()) / 86400000);
        if (d < 7) trend[6 - d]++;
      });
      setWeekTrend(trend);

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
    } catch (e) { console.error(e); } finally { setBusy(false); }
  }, [user?.id, shipments.length]);

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);
  useEffect(() => { load(); }, [load]);

  const needsDDS = useMemo(() => recent.filter(s => s.status !== 'completed' && (!s.compliance_score || s.compliance_score < 100)).length, [recent]);
  const daysToDeadline = Math.ceil((new Date('2025-12-30').getTime() - Date.now()) / 86400000);
  const urgent = daysToDeadline < 90;

  if (!loading && user && user.onboarded === false) return <OnboardingWizard />;
  if (loading || !user) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;

  const C = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' };
  const pill = (s: string) => {
    const M: Record<string, [string, string]> = { draft: ['#f1f5f9','#64748b'], processing: ['#dbeafe','#1d4ed8'], completed: ['#dcfce7','#166534'], paid: ['#ede9fe','#7c3aed'] };
    const [bg, col] = M[s] ?? M.draft;
    return <span style={{ padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: bg, color: col }}>{s}</span>;
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f5f8ff', fontFamily: "'Inter', sans-serif" }}>
      
      {/* ── Navbar ────────────────────────────────────────────────── */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', position: 'sticky', top: 0, zIndex: 10 }}>
        <div>
          <h1 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Dashboard</h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{user.companyName} • EUDR Portal</p>
        </div>
        <button onClick={() => router.push('/shipments')} style={{ background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', border: 'none', padding: '8px 18px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7 }}>
          <DI.Plus /> Upload Farmers
        </button>
      </header>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── 1. DECISION HERO BANNER ─────────────────────────────── */}
        <div style={{ background: 'linear-gradient(120deg, #0f1e3d 0%, #1a56db 100%)', borderRadius: 16, padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#fff', boxShadow: '0 4px 20px rgba(26,86,219,0.2)' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
              {needsDDS > 0 ? `⚠️ Action: ${needsDDS} Shipments need DDS filings` : `✓ Compliance Status: 100% Verified`}
            </h2>
            <p style={{ margin: '4px 0 0', color: '#bfdbfe', fontSize: 13 }}>Next filing due soon. {daysToDeadline} days remaining until enforcement.</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 20px', borderRadius: 12, textAlign: 'center', border: '1px solid rgba(255,255,255,0.2)' }}>
              <p style={{ margin: 0, fontSize: 10, textTransform: 'uppercase' }}>Deadline</p>
              <p style={{ margin: 0, fontSize: 22, fontWeight: 800, color: urgent ? '#fbbf24' : '#4ade80' }}>{daysToDeadline}d</p>
            </div>
            <button onClick={() => router.push('/dds/new')} style={{ background: '#fff', color: '#1a56db', border: 'none', padding: '0 24px', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Generate DDS</button>
          </div>
        </div>

        {/* ── 2. WORKFLOW PROGRESS ────────────────────────────────── */}
        <div style={{ ...C, padding: '20px 40px', display: 'flex', justifyContent: 'space-between' }}>
          {[
            { label: 'Farmers', sub: `${stats.totalFarmers} Registered`, active: stats.totalFarmers > 0 },
            { label: 'Satellite', sub: `${stats.compliantFarmers} Verified`, active: stats.compliantFarmers > 0 },
            { label: 'Shipments', sub: `${stats.totalShipments} Active`, active: stats.totalShipments > 0 },
            { label: 'DDS Filing', sub: `${stats.totalDDS} Filed`, active: stats.totalDDS > 0 },
          ].map((step, i, arr) => (
            <div key={step.label} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{ textAlign: 'center', flex: 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: step.active ? '#dcfce7' : '#f1f5f9', color: step.active ? '#16a34a' : '#94a3b8' }}>
                  {step.active ? <DI.Check /> : <span>{i+1}</span>}
                </div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700 }}>{step.label}</p>
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{step.sub}</p>
              </div>
              {i < arr.length - 1 && <div style={{ height: 2, background: '#f1f5f9', flex: 1, margin: '0 10px', marginTop: -20 }} />}
            </div>
          ))}
        </div>

        {/* ── 3. KPI GRID ─────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
          {[
            { label: 'Total Shipments', val: stats.totalShipments, sub: 'Active exports', icon: DI.Ship, accent: '#eff6ff', trend: weekTrend, trendColor: '#1a56db' },
            { label: 'Farmers', val: stats.totalFarmers, sub: `${stats.totalLandHa} ha area`, icon: DI.Leaf, accent: '#f0fdf4', trend: [], trendColor: '#16a34a' },
            { label: 'DDS Submitted', val: stats.totalDDS, sub: 'EU filings', icon: DI.Globe, accent: '#faf5ff', trend: [], trendColor: '#7c3aed' },
            { label: 'Compliance Rate', val: `${Math.round((stats.compliantFarmers/stats.totalFarmers)*100 || 0)}%`, sub: `${stats.riskFarmers} at risk`, icon: DI.Trend, accent: '#f0fdf4', trend: [], trendColor: '#16a34a' },
          ].map(card => (
            <div key={card.label} style={{ ...C, padding: '16px 18px' }}>
              <div style={{ background: card.accent, borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><card.icon /></div>
              <p style={{ margin: 0, fontSize: 26, fontWeight: 800, lineHeight: 1 }}>{card.val}</p>
              <p style={{ margin: '4px 0 2px', fontSize: 12, fontWeight: 600 }}>{card.label}</p>
              <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>{card.sub}</p>
              {card.trend.length > 0 && <div style={{ marginTop: 10 }}><Sparkline values={card.trend} color={card.trendColor} /></div>}
            </div>
          ))}
        </div>

        {/* ── 4. MIDDLE VISUALS ───────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 14 }}>
          {/* Donut Chart */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700 }}>Satellite Verification</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <DonutChart {...stats} total={stats.totalFarmers} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[{ l: 'Compliant', v: stats.compliantFarmers, c: '#22c55e' }, { l: 'At risk', v: stats.riskFarmers, c: '#f97316' }, { l: 'Pending', v: stats.pendingFarmers, c: '#94a3b8' }].map(r => (
                  <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    <span style={{ color: '#64748b' }}>{r.l}</span>
                    <span style={{ fontWeight: 700, color: r.c }}>{r.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* Monthly Trend */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700 }}>Monthly Shipments</p>
            <BarChart data={monthly} />
          </div>
          {/* Quick Actions */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700 }}>Smart Actions</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: 'Upload Farmers', sub: 'Bulk CSV import', primary: true, href: '/shipments' },
                { label: 'Generate DDS', sub: 'Ready for Shipment#1', primary: false, href: '/dds/new' },
                { label: 'Run Satellite Check', sub: 'Verify pending plots', primary: false, href: '/farmers' },
              ].map(a => (
                <button key={a.label} onClick={() => router.push(a.href)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 9, cursor: 'pointer', border: a.primary ? 'none' : '1px solid #e2e8f0', background: a.primary ? '#1a56db' : '#f8fafc', color: a.primary ? '#fff' : '#0f172a' }}>
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700 }}>{a.label}</p>
                    <p style={{ margin: 0, fontSize: 10, opacity: 0.8 }}>{a.sub}</p>
                  </div>
                  <DI.ArrowRight />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── 5. TABLES ───────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.7fr', gap: 14 }}>
          {/* Compliance List */}
          <div style={{ ...C, padding: '18px 20px' }}>
            <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700 }}>Shipment Compliance</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recent.slice(0, 4).map(s => {
                const sc = s.compliance_score ?? 0;
                const bc = sc >= 80 ? '#22c55e' : sc >= 50 ? '#f97316' : '#ef4444';
                return (
                  <div key={s.id} onClick={() => router.push(`/shipments/${s.id}`)} style={{ cursor: 'pointer' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{s.shipment_name}</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: bc }}>{sc}%</span>
                    </div>
                    <div style={{ height: 6, background: '#f1f5f9', borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${sc}%`, background: bc }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Shipments Table */}
          <div style={{ ...C, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>Recent Shipments</p>
              <button onClick={() => router.push('/shipments/list')} style={{ fontSize: 11, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>View all →</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 70px', padding: '10px 20px', background: '#fafafa', fontSize: 10, color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
              <span>Shipment</span><span>Destination</span><span>Compliance</span><span>Status</span>
            </div>
            {recent.map(s => (
              <div key={s.id} onClick={() => router.push(`/shipments/${s.id}`)} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 70px', padding: '12px 20px', borderBottom: '1px solid #f8fafc', alignItems: 'center', cursor: 'pointer' }}>
                <div><p style={{ margin: 0, fontSize: 12, fontWeight: 600 }}>{s.shipment_name}</p><p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{s.product_type}</p></div>
                <span style={{ fontSize: 11 }}>{s.destination_country}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ flex: 1, height: 4, background: '#f1f5f9', borderRadius: 10 }}><div style={{ width: `${s.compliance_score || 0}%`, height: '100%', background: (s.compliance_score || 0) >= 80 ? '#22c55e' : '#f97316' }} /></div>
                  <span style={{ fontSize: 10, fontWeight: 700 }}>{s.compliance_score || 0}%</span>
                </div>
                {pill(s.status)}
              </div>
            ))}
          </div>
        </div>

        {/* ── 6. DEADLINE NOTIFICATION ───────────────────────────── */}
        {daysToDeadline > 0 && (
          <div style={{ background: urgent ? '#fffbeb' : '#eff6ff', border: `1px solid ${urgent ? '#fde68a' : '#bfdbfe'}`, borderRadius: 12, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 20 }}>{urgent ? '⚠️' : '🌍'}</span>
              <p style={{ margin: 0, fontSize: 13, color: urgent ? '#92400e' : '#1e3a5f' }}>
                <strong>EUDR Enforcement:</strong> {daysToDeadline} days left. All shipments require verified DDS with satellite-checked GPS.
              </p>
            </div>
            <button onClick={() => router.push('/dds/new')} style={{ background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>Generate DDS Now</button>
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
