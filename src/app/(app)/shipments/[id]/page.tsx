'use client';

import React, { use, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const IcoBack    = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoFarmer  = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IcoAI      = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 0 2h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1 0-2h1a7 7 0 0 1 7-7h1V5.73A2 2 0 0 1 10 4a2 2 0 0 1 2-2z"/><circle cx="7.5" cy="14.5" r="1.5" fill="currentColor"/><circle cx="16.5" cy="14.5" r="1.5" fill="currentColor"/></svg>;
const IcoCert    = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>;
const IcoLock    = () => <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
const IcoSpark   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>;
const IcoUsers   = () => <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IcoCheck   = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoWarning = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#d97706" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
const IcoDanger  = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#dc2626" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>;

// ─── Types ────────────────────────────────────────────────────────────────────
interface Shipment {
  id: string;
  user_id: string;
  shipment_name: string | null;
  product_type: string | null;
  destination_country: string | null;
  status: string | null;
  farmer_count: number | null;
  total_land_area: number | null;
  compliance_score: number | null;
  created_at: string;
  updated_at: string | null;
}

interface Farmer {
  id: string;
  farmer_name: string;
  village: string | null;
  land_area_hectares: number | null;
  gps_latitude: number | null;
  gps_longitude: number | null;
  satellite_status: string | null;
  risk_level: string | null;
  created_at: string;
}

interface AIActionItem {
  priority: string;
  title: string;
  detail: string;
  deadline: string;
}

interface AIResult {
  headline: string;
  compliance_score: number;
  risk_level: string;
  summary: string;
  action_items: AIActionItem[];
  ready_to_file_dds: boolean;
  blocking_issues: string[];
  positive_signals: string[];
}

const Skel = ({ h = 14, w = '100%' }: { h?: number; w?: string }) => (
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

const RISK_COLORS: Record<string, [string, string]> = {
  Low:    ['#dcfce7', '#15803d'],
  Medium: ['#fef3c7', '#92400e'],
  High:   ['#fee2e2', '#b91c1c'],
};

const STATUS_COLORS: Record<string, [string, string]> = {
  draft:     ['#f1f5f9', '#475569'],
  active:    ['#dbeafe', '#1e40af'],
  submitted: ['#dcfce7', '#15803d'],
  pending:   ['#fef3c7', '#92400e'],
  rejected:  ['#fee2e2', '#b91c1c'],
};

export default function ShipmentDetailPage({
  params,
}: {
  params: { id: string } | Promise<{ id: string }>;
}) {
  const resolvedParams = params instanceof Promise ? use(params) : params;
  const shipmentId = resolvedParams.id;
  const router   = useRouter();
  const { user, loading } = useApp();
  const plan     = user?.plan ?? 'Free';
  const canAI    = plan === 'Pro' || plan === 'Enterprise';

  const [shipment,   setShipment]   = useState<Shipment | null>(null);
  const [farmers,    setFarmers]    = useState<Farmer[]>([]);
  const [shipBusy,   setShipBusy]   = useState(true);
  const [farmBusy,   setFarmBusy]   = useState(true);
  const [notFound,   setNotFound]   = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [showAddFarmer,   setShowAddFarmer]   = useState(false);
  const [importBusy,      setImportBusy]      = useState(false);
  const [importError,     setImportError]     = useState('');
  const [importSuccess,   setImportSuccess]   = useState('');

  const hasFetched = useRef(false);

  const [activeTab, setActiveTab]   = useState<'farmers' | 'advisor' | 'certificate'>('farmers');

  // AI advisor state
  const [aiRunning, setAiRunning]   = useState(false);
  const [aiResult,  setAiResult]    = useState<AIResult | null>(null);
  const [aiError,   setAiError]     = useState('');

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  // ── Fetch shipment ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user?.id || !shipmentId) return;
    if (hasFetched.current) return;
    hasFetched.current = true;
    const uid = user.id;
    setShipBusy(true);
    supabase
      .from('shipments')
      .select('id,user_id,shipment_name,product_type,destination_country,status,farmer_count,total_land_area,compliance_score,created_at,updated_at')
      .eq('id', shipmentId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          if (uid) setNotFound(true);
        } else {
          setShipment(data as Shipment);
        }
        setShipBusy(false);
      });
  }, [user?.id, shipmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fetch farmers for this shipment ────────────────────────────────────────
  async function loadFarmers() {
    setFarmBusy(true);
    const { data } = await supabase
      .from('shipment_farmers')
      .select('id,farmer_name,village,land_area_hectares,gps_latitude,gps_longitude,satellite_status,risk_level,created_at')
      .eq('shipment_id', shipmentId)
      .is('deleted_at', null)
      .order('farmer_name', { ascending: true });
    setFarmers((data ?? []) as Farmer[]);
    setFarmBusy(false);
  }

  async function loadShipment() {
    if (!user?.id) return;
    const { data } = await supabase
      .from('shipments')
      .select('id,user_id,shipment_name,product_type,destination_country,status,farmer_count,total_land_area,compliance_score,created_at,updated_at')
      .eq('id', shipmentId)
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .single();
    if (data) setShipment(data as Shipment);
  }

  useEffect(() => {
    if (!user?.id || !shipmentId) return;
    loadFarmers();
  }, [user?.id, shipmentId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Run AI analysis ─────────────────────────────────────────────────────────
  async function runAIAnalysis() {
    if (!canAI) return;
    setAiRunning(true);
    setAiError('');
    setAiResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setAiError('Session expired. Please refresh the page and try again.');
        return;
      }
      const res = await fetch(
        process.env.NEXT_PUBLIC_SUPABASE_URL + '/functions/v1/ai-compliance-advisor',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + session.access_token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ shipment_id: shipmentId }),
        }
      );
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const json = await res.json();
      setAiResult(json as AIResult);
    } catch (e: unknown) {
      setAiError(e instanceof Error ? e.message : 'AI analysis failed. Please try again.');
    } finally {
      setAiRunning(false);
    }
  }

  // ── Bulk import farmers ─────────────────────────────────────────────────────
  async function handleImport(csvText: string) {
    setImportBusy(true);
    setImportError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setImportError('Session expired. Please refresh.');
        return;
      }
      const res = await fetch(
        process.env.NEXT_PUBLIC_SUPABASE_URL + '/functions/v1/bulk-import-farmers',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + session.access_token,
          },
          body: JSON.stringify({ shipment_id: shipmentId, csv: csvText }),
        }
      );
      const json = await res.json();
      if (!res.ok || json.success === false) {
        setImportError(json.error ?? `Import failed (${res.status})`);
        return;
      }
      setShowImportModal(false);
      await loadFarmers();
      await loadShipment();
      setImportSuccess(`${json.inserted ?? 'Farmers'} imported successfully.`);
      setTimeout(() => setImportSuccess(''), 5000);
    } catch (e: unknown) {
      setImportError(e instanceof Error ? e.message : 'Import failed. Please try again.');
    } finally {
      setImportBusy(false);
    }
  }

  // ─── Derived ────────────────────────────────────────────────────────────────
  const score      = shipment?.compliance_score ?? null;
  const scoreColor = score === null ? '#94a3b8' : score >= 80 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
  const [sBg, sFg] = STATUS_COLORS[shipment?.status ?? 'draft'] ?? STATUS_COLORS.draft;

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };
  const TAB_BTN = (active: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 7,
    padding: '8px 18px', borderRadius: 9, border: 'none', cursor: 'pointer',
    fontSize: 13, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s',
    background: active ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent',
    color: active ? '#fff' : '#64748b',
    boxShadow: active ? '0 2px 10px rgba(26,86,219,0.3)' : 'none',
  });

  // ─── Loading / error states ──────────────────────────────────────────────────
  if (loading || shipBusy) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
  if (!user) return null;

  if (notFound) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>Shipment not found</p>
        <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 20px' }}>This shipment may have been deleted or you don't have access.</p>
        <button onClick={() => router.push('/shipments/list')}
          style={{ padding: '10px 22px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
          ← Back to shipments
        </button>
      </div>
      <style>{`*{box-sizing:border-box}`}</style>
    </div>
  );

  // ─── Main render ────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* ── Topbar ──────────────────────────────────────────────────────────── */}
      <header id="nx-ship-header" style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: '#475569', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
            onMouseEnter={e => { const el = e.currentTarget; el.style.background = '#f8fafc'; el.style.borderColor = '#1a56db'; el.style.color = '#1a56db'; }}
            onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'none'; el.style.borderColor = '#e2e8f0'; el.style.color = '#475569'; }}>
            <IcoBack /> Shipments
          </button>
          {shipBusy
            ? <Skel h={16} w="160px" />
            : <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>{shipment?.shipment_name ?? 'Untitled shipment'}</h1>
          }
        </div>
        {!shipBusy && shipment && (
          <span style={{ fontSize: 11, fontWeight: 700, background: sBg, color: sFg, padding: '3px 10px', borderRadius: 20, textTransform: 'capitalize' }}>
            {shipment.status ?? 'draft'}
          </span>
        )}
      </header>

      <div id="nx-ship-pad" style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Hero stats strip ───────────────────────────────────────────────── */}
        <div id="nx-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[
            {
              label: 'Commodity',
              value: shipBusy ? null : (shipment?.product_type ?? '—'),
              sub: 'Product type',
            },
            {
              label: 'Destination',
              value: shipBusy ? null : (shipment?.destination_country ?? '—'),
              sub: 'Export market',
            },
            {
              label: 'Farmers',
              value: shipBusy ? null : String(shipment?.farmer_count ?? farmers.length),
              sub: 'Registered',
            },
            {
              label: 'Compliance',
              value: shipBusy ? null : (score !== null ? `${score}%` : 'Pending'),
              sub: 'EUDR score',
              color: scoreColor,
            },
          ].map(({ label, value, sub, color }) => (
            <div key={label} style={{ ...C, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 6px' }}>{label}</p>
              {value === null
                ? <Skel h={22} w="70%" />
                : <p style={{ fontSize: 20, fontWeight: 800, color: color ?? '#0f172a', margin: '0 0 2px', letterSpacing: '-0.02em' }}>{value}</p>
              }
              <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{sub}</p>
            </div>
          ))}
        </div>

        {/* ── Tab bar ───────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 12, padding: 4, display: 'flex', gap: 2, width: 'fit-content', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <button style={TAB_BTN(activeTab === 'farmers')} onClick={() => setActiveTab('farmers')}>
            <IcoFarmer /> Farmers
          </button>
          <button style={TAB_BTN(activeTab === 'advisor')} onClick={() => setActiveTab('advisor')}>
            <IcoAI /> AI Advisor
          </button>
          <button style={TAB_BTN(activeTab === 'certificate')} onClick={() => setActiveTab('certificate')}>
            <IcoCert /> Certificate
          </button>
        </div>

        {/* ── Tab content ────────────────────────────────────────────────────── */}

        {/* ── FARMERS TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'farmers' && (
          <div style={{ ...C, overflow: 'hidden' }}>
            {farmBusy ? (
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[1,2,3,4].map(i => <Skel key={i} h={44} />)}
              </div>
            ) : farmers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><IcoUsers /></div>
                <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>No farmers yet</p>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 20px' }}>
                  No farmers added yet. Upload a CSV or add manually.
                </p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={() => setShowImportModal(true)}
                    style={{ background: '#1a56db', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
                    Upload CSV
                  </button>
                  <button onClick={() => setShowAddFarmer(true)}
                    style={{ background: '#fff', color: '#1a56db', border: '1px solid #1a56db', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
                    Add Farmer
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Table header */}
                <div id="nx-farm-thead" style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 100px', padding: '10px 20px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
                  {['Farmer','Village','Area (ha)','Satellite','Risk'].map(h => (
                    <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                  ))}
                </div>
                {farmers.map(f => {
                  const [rBg, rFg] = RISK_COLORS[f.risk_level ?? 'Low'] ?? RISK_COLORS.Low;
                  const satOk = f.satellite_status === 'clear' || f.satellite_status === 'passed';
                  const satIcon = satOk ? <IcoCheck /> : f.satellite_status === 'pending' ? <IcoWarning /> : <IcoDanger />;
                  const satColor = satOk ? '#16a34a' : f.satellite_status === 'pending' ? '#d97706' : '#dc2626';
                  return (
                    <div key={f.id} id="nx-farm-row"
                      style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 100px', padding: '12px 20px', gap: 8, borderBottom: '1px solid #f8fafc', alignItems: 'center', transition: 'background 0.1s', cursor: 'pointer' }}
                      onClick={() => router.push(`/farmers/${f.id}`)}
                      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.farmer_name}</p>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.village ?? '—'}</span>
                      <span style={{ fontSize: 12, color: '#475569' }}>{f.land_area_hectares != null ? f.land_area_hectares.toFixed(2) : '—'}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: satColor }}>
                        {satIcon}
                        <span style={{ textTransform: 'capitalize' }}>{f.satellite_status ?? 'pending'}</span>
                      </span>
                      <span style={{ display: 'inline-block', padding: '3px 10px', background: rBg, color: rFg, borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                        {f.risk_level ?? 'Low'}
                      </span>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* ── AI ADVISOR TAB ───────────────────────────────────────────────── */}
        {activeTab === 'advisor' && (
          <div>
            {canAI ? (
              /* Pro/Enterprise: show AI analysis tool */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ ...C, padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>AI Compliance Advisor</h2>
                      <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                        Analyses your shipment data against EUDR requirements and generates a compliance risk report.
                      </p>
                    </div>
                    <button onClick={runAIAnalysis} disabled={aiRunning}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: aiRunning ? '#94a3b8' : 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: aiRunning ? 'not-allowed' : 'pointer', fontFamily: 'inherit', flexShrink: 0, boxShadow: aiRunning ? 'none' : '0 2px 10px rgba(124,58,237,0.35)', transition: 'all 0.15s' }}>
                      {aiRunning
                        ? <><AiSpinner /> Analysing…</>
                        : <><IcoSpark /> Run AI compliance analysis</>
                      }
                    </button>
                  </div>
                </div>

                {aiError && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#b91c1c' }}>
                    {aiError}
                  </div>
                )}

                {aiResult && (() => {
                  const actionItems = Array.isArray(aiResult.action_items)  ? aiResult.action_items  : [];
                  const blocking    = Array.isArray(aiResult.blocking_issues) ? aiResult.blocking_issues : [];
                  const positive    = Array.isArray(aiResult.positive_signals) ? aiResult.positive_signals : [];
                  const score       = Number(aiResult.compliance_score);
                  const scoreColor  = score >= 80 ? '#16a34a' : score >= 50 ? '#d97706' : '#dc2626';
                  const dds         = aiResult.ready_to_file_dds;
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                      {/* Headline + score + DDS readiness */}
                      <div style={{ ...C, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                        <div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.01em' }}>{String(aiResult.headline ?? '')}</h3>
                          <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 8px' }}>Risk level: <strong style={{ color: String(aiResult.risk_level) === 'Low' ? '#16a34a' : String(aiResult.risk_level) === 'Medium' ? '#d97706' : '#dc2626' }}>{String(aiResult.risk_level ?? '')}</strong></p>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: dds ? '#dcfce7' : '#fef3c7', color: dds ? '#15803d' : '#92400e' }}>
                            {dds ? '✓ Ready to file DDS' : '⚠ Not ready to file DDS'}
                          </span>
                        </div>
                        <div style={{ textAlign: 'center', flexShrink: 0 }}>
                          <div style={{ fontSize: 32, fontWeight: 900, color: scoreColor, letterSpacing: '-0.03em' }}>
                            {score}%
                          </div>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Compliance</div>
                        </div>
                      </div>

                      {/* Summary */}
                      <div style={{ ...C, padding: '20px 24px' }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 10px' }}>Summary</p>
                        <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.65, margin: 0 }}>{String(aiResult.summary ?? '')}</p>
                      </div>

                      {/* Blocking issues */}
                      {blocking.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px', border: '1px solid #fecaca', background: '#fff7f7' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Blocking issues</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {blocking.map((issue: string, i: number) => (
                              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ flexShrink: 0, marginTop: 1 }}><IcoDanger /></span>
                                <p style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.55, margin: 0 }}>{String(issue)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Positive signals */}
                      {positive.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px', border: '1px solid #bbf7d0', background: '#f0fdf4' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Positive signals</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {positive.map((signal: string, i: number) => (
                              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ flexShrink: 0, marginTop: 1 }}><IcoCheck /></span>
                                <p style={{ fontSize: 13, color: '#14532d', lineHeight: 1.55, margin: 0 }}>{String(signal)}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action items */}
                      {actionItems.length > 0 && (
                        <div style={{ ...C, padding: '20px 24px' }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em', margin: '0 0 12px' }}>Action items</p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {actionItems.map((item: AIActionItem, i: number) => {
                              const pStr   = String(item.priority ?? '');
                              const pColor = pStr === 'High' ? '#dc2626' : pStr === 'Medium' ? '#d97706' : '#16a34a';
                              const pBg    = pStr === 'High' ? '#fee2e2' : pStr === 'Medium' ? '#fef3c7' : '#dcfce7';
                              return (
                                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 14px', background: '#fafbfd', borderRadius: 10, border: '1px solid #f0f4ff' }}>
                                  <span style={{ flexShrink: 0, marginTop: 2, width: 20, height: 20, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800, color: '#1a56db' }}>{i + 1}</span>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{String(item.title ?? '')}</span>
                                      {pStr && (
                                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: pBg, color: pColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{pStr}</span>
                                      )}
                                    </div>
                                    <p style={{ fontSize: 12, color: '#475569', lineHeight: 1.55, margin: '0 0 4px' }}>{String(item.detail ?? '')}</p>
                                    {item.deadline && (
                                      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>Deadline: {String(item.deadline)}</p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {!aiResult && !aiRunning && !aiError && (
                  <div style={{ ...C, padding: '48px 24px', textAlign: 'center' }}>
                    <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                      <IcoAI />
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>Ready to analyse</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>Click "Run AI compliance analysis" to get your EUDR risk report</p>
                  </div>
                )}
              </div>
            ) : (
              /* Free/Basic: upgrade gate */
              <div style={{ ...C, padding: '56px 24px', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f8fafc', border: '1.5px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
                  <IcoLock />
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', letterSpacing: '-0.01em' }}>
                  AI Compliance Advisor — Available on Pro plan
                </h3>
                <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 24px', maxWidth: 360, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
                  Upgrade to Pro to unlock AI-powered EUDR compliance analysis, risk summaries, and actionable recommendations for each shipment.
                </p>
                <button onClick={() => router.push('/upgrade')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 28px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 14px rgba(26,86,219,0.35)' }}>
                  Upgrade to Pro →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── CERTIFICATE TAB ──────────────────────────────────────────────── */}
        {activeTab === 'certificate' && (
          <div style={{ ...C, padding: '24px' }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 6px' }}>EUDR Due Diligence Statement</h2>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
              Generate your DDS certificate for this shipment to submit via EU TRACES NT.
            </p>
            <button onClick={() => router.push(`/dds?shipment=${shipmentId}`)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(26,86,219,0.3)' }}>
              <IcoCert /> Generate DDS certificate
            </button>
          </div>
        )}

      </div>

      {/* ── Success toast ─────────────────────────────────────────────────────── */}
      {importSuccess && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#dcfce7', border: '1px solid #bbf7d0', color: '#15803d', fontSize: 13, fontWeight: 600, padding: '12px 24px', borderRadius: 10, boxShadow: '0 4px 16px rgba(0,0,0,0.12)', zIndex: 100, fontFamily: 'inherit' }}>
          {importSuccess}
        </div>
      )}

      {/* ── Import CSV modal ──────────────────────────────────────────────────── */}
      {showImportModal && (
        <ImportModal
          onClose={() => { setShowImportModal(false); setImportError(''); }}
          onImport={handleImport}
          busy={importBusy}
          error={importError}
        />
      )}

      {/* ── Responsive CSS ────────────────────────────────────────────────────── */}
      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }

        @media (min-width: 1280px) {
          #nx-ship-pad { padding: 24px 40px !important; }
        }
        @media (max-width: 1023px) {
          #nx-ship-pad   { padding: 16px 20px !important; }
          #nx-stats-grid { grid-template-columns: repeat(2,1fr) !important; }
          #nx-ship-header{ padding: 0 20px !important; }
        }
        @media (max-width: 767px) {
          #nx-ship-pad   { padding: 12px 14px !important; }
          #nx-stats-grid { grid-template-columns: repeat(2,1fr) !important; gap: 8px !important; }
          #nx-ship-header{ padding: 0 14px !important; }
          #nx-farm-thead,
          #nx-farm-row   { grid-template-columns: 2fr 1fr 100px !important; }
          #nx-farm-thead > span:nth-child(3),
          #nx-farm-row   > span:nth-child(3),
          #nx-farm-thead > span:nth-child(4),
          #nx-farm-row   > span:nth-child(4) { display: none !important; }
        }
        @media (max-width: 479px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; }
          #nx-ship-header{ height: 54px !important; }
        }
      `}</style>
    </div>
  );
}

function AiSpinner() {
  return (
    <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', flexShrink: 0 }} />
  );
}

function ImportModal({
  onClose, onImport, busy, error,
}: {
  onClose: () => void;
  onImport: (csv: string) => void;
  busy: boolean;
  error: string;
}) {
  const [csvText, setCsvText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setCsvText((ev.target?.result as string) ?? '');
    reader.readAsText(file);
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '28px 28px 24px', width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(15,23,42,0.18)', fontFamily: "'Inter',system-ui,sans-serif" }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>Import Farmers from CSV</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#94a3b8', lineHeight: 1 }}>×</button>
        </div>
        <p style={{ fontSize: 12, color: '#64748b', margin: '0 0 16px', lineHeight: 1.6 }}>
          CSV must include a header row with columns: <strong>farmer_name</strong>, village, land_area_hectares, gps_latitude, gps_longitude.
        </p>
        <div style={{ border: '2px dashed #e2e8f0', borderRadius: 10, padding: '20px', textAlign: 'center', marginBottom: 14, cursor: 'pointer' }}
          onClick={() => fileRef.current?.click()}>
          <input ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={handleFile} />
          <p style={{ fontSize: 13, color: '#475569', margin: 0 }}>
            {csvText ? '✓ File loaded — ready to import' : 'Click to select a CSV file'}
          </p>
        </div>
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#b91c1c', marginBottom: 14 }}>
            {error}
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '9px 18px', background: '#f1f5f9', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, color: '#475569', cursor: 'pointer', fontFamily: 'inherit' }}>
            Cancel
          </button>
          <button onClick={() => csvText && onImport(csvText)} disabled={!csvText || busy}
            style={{ padding: '9px 18px', background: !csvText || busy ? '#94a3b8' : '#1a56db', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, color: '#fff', cursor: !csvText || busy ? 'not-allowed' : 'pointer', fontFamily: 'inherit', minWidth: 90 }}>
            {busy ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
