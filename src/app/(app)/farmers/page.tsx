'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';

interface Farmer {
  id: string;
  farmer_name: string;
  satellite_status: 'pending' | 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
  satellite_checked_at: string | null;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  village: string | null;
  district: string | null;
  state: string | null;
  crop_type: string | null;
  shipment_id: string;
}

// ─── Dynamic imports with safe fallbacks ──────────────────────────────────────
const FarmerMap = dynamic(
  () => import('@/components/FarmerMap').catch(() => {
    const Fallback = ({ height }: { height: number }) => (
      <div style={{ height, background: '#f0f4ff', borderRadius: 12, border: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 12l2 2 4-4"/></svg>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Map loading…</p>
        </div>
      </div>
    );
    return { default: Fallback } as never;
  }),
  {
    ssr: false,
    loading: () => (
      <div style={{ height: 400, background: '#f0f4ff', borderRadius: 12, border: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
          <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Loading map…</p>
        </div>
      </div>
    ),
  }
);

const SatelliteStatusCard = dynamic(
  () => import('@/components/SatelliteStatusCard').catch(() => {
    const Fallback = () => null;
    return { default: Fallback } as never;
  }),
  { ssr: false }
);

// ─── SVG icons ────────────────────────────────────────────────────────────────
const IcoSat    = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/></svg>;
const IcoUpload = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoSearch = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoChevRight = () => <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>;

// ─── Status config ────────────────────────────────────────────────────────────
const SC: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  compliant: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e', label: 'Compliant' },
  risk:      { bg: '#ffedd5', text: '#c2410c', dot: '#f97316', label: 'At Risk'   },
  failed:    { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444', label: 'Failed'    },
  pending:   { bg: '#dbeafe', text: '#1d4ed8', dot: '#60a5fa', label: 'Scanning'  },
};

const Skel = ({ h = 14, w = '100%' }: { h?: number; w?: string }) => (
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

export default function FarmersPage() {
  const router = useRouter();
  const { user, loading } = useApp();

  const [farmers, setFarmers]               = useState<Farmer[]>([]);
  const [farmersLoading, setFarmersLoading] = useState(true);
  const [lastUpdate, setLastUpdate]         = useState<Date | null>(null);
  const [selectedFarmer, setSelectedFarmer] = useState<Farmer | null>(null);
  const [filterStatus, setFilterStatus]     = useState('all');
  const [searchQuery, setSearchQuery]       = useState('');
  const [runningChecks, setRunningChecks]   = useState(false);
  const [showSearch, setShowSearch]         = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const loadFarmers = useCallback(async () => {
    if (!user?.id) return;
    setFarmersLoading(true);
    try {
      const { data } = await supabase
        .from('shipment_farmers')
        .select('id,farmer_name,satellite_status,deforestation_detected,satellite_checked_at,gps_latitude,gps_longitude,land_area_hectares,village,district,state,crop_type,shipment_id')
        .eq('user_id', user.id)
        .is('deleted_at', null)
        .order('farmer_name');
      setFarmers((data ?? []) as Farmer[]);
    } catch (e) { console.error(e); }
    finally { setFarmersLoading(false); }
  }, [user?.id]);

  useEffect(() => { loadFarmers(); }, [loadFarmers]);

  // Realtime subscription
  useEffect(() => {
    if (!user?.id) return;
    channelRef.current = supabase
      .channel(`farmers-rt-${user.id}`)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shipment_farmers', filter: `user_id=eq.${user.id}` },
        (payload) => {
          const updated = payload.new as Farmer;
          setFarmers(prev => prev.map(f => f.id === updated.id ? { ...f, ...updated } : f));
          setLastUpdate(new Date());
        }
      ).subscribe();
    return () => { if (channelRef.current) supabase.removeChannel(channelRef.current); };
  }, [user?.id]);

  async function runAllChecks() {
    if (!user?.id) return;
    const uid = user.id;
    setRunningChecks(true);
    try {
      const pendingIds = farmers
        .filter(f => f.satellite_status === 'pending')
        .map(f => f.id);

      if (pendingIds.length > 0) {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch('/api/satellite/verify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
          },
          body: JSON.stringify({ farmerIds: pendingIds, userId: uid }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const errMsg = errData.error || 'Unknown server error from satellite verification.';
          window.alert(`Verification failed: ${errMsg}`);
          return; // Stop here, finally block will reset runningChecks
        }
      }
      setTimeout(() => loadFarmers(), 3000);
    } catch (e) { 
      console.error(e); 
      window.alert('A network error occurred while running checks.');
    }
    finally { setRunningChecks(false); }
  }

  const total     = farmers.length;
  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const failed    = farmers.filter(f => f.satellite_status === 'failed').length;
  const totalHa   = farmers.reduce((s, f) => s + Number(f.land_area_hectares || 0), 0);
  const pct       = total > 0 ? Math.round((compliant / total) * 100) : 0;

  const filtered = farmers.filter(f => {
    const ms = filterStatus === 'all' || f.satellite_status === filterStatus;
    const mq = !searchQuery ||
      (f.farmer_name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.village ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.district ?? '').toLowerCase().includes(searchQuery.toLowerCase());
    return ms && mq;
  });

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  return (
    <div id="nx-farmers-page" style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Topbar ─────────────────────────────────────────────────────────── */}
      <header id="nx-farmers-header" style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a', whiteSpace: 'nowrap' }}>Farms &amp; Map</h1>
            {(pending > 0 || runningChecks) && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#1a56db', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#1a56db', display: 'inline-block', animation: 'nx-ping 1.5s infinite' }} />
                Live
              </span>
            )}
          </div>
          <p id="nx-farmers-subtitle" style={{ fontSize: 11, color: '#94a3b8', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {total} farmers · {totalHa.toFixed(1)} ha · {pct}% compliant
            {lastUpdate && ` · ${lastUpdate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </div>
        <div id="nx-farmers-actions" style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {/* Mobile search toggle */}
          <button id="nx-search-toggle" onClick={() => setShowSearch(s => !s)}
            style={{ display: 'none', padding: '8px', border: '1px solid #e4eaf4', borderRadius: 9, background: showSearch ? '#eff6ff' : '#f8fafc', cursor: 'pointer', color: showSearch ? '#1a56db' : '#64748b' }}>
            <IcoSearch />
          </button>
          {pending > 0 && (
            <button onClick={runAllChecks} disabled={runningChecks}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 14px', fontSize: 12, fontWeight: 600, cursor: runningChecks ? 'wait' : 'pointer', boxShadow: '0 2px 8px rgba(26,86,219,0.22)', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
              {runningChecks
                ? <><div style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Running…</>
                : <><IcoSat /> Run {pending} check{pending !== 1 ? 's' : ''}</>}
            </button>
          )}
          <button onClick={() => router.push('/shipments/import')}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '8px 14px', fontSize: 12, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            <IcoUpload /> <span id="nx-upload-label">Upload CSV</span>
          </button>
        </div>
      </header>

      {/* ── Mobile search bar (collapses) ──────────────────────────────────── */}
      <div id="nx-mob-search" style={{ padding: '10px 16px', background: '#fff', borderBottom: '1px solid #e4eaf4', display: showSearch ? 'block' : 'none' }}>
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
          <input
            placeholder="Search name, village…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            autoFocus={showSearch}
            style={{ width: '100%', padding: '8px 12px 8px 34px', border: '1.5px solid #1a56db', borderRadius: 9, fontSize: 13, color: '#374151', outline: 'none', background: '#f8fafc', fontFamily: 'inherit', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      <div id="nx-farmers-body" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── KPI strip ──────────────────────────────────────────────────────── */}
        <div id="nx-farmers-kpi" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10 }}>
          {[
            { label: 'Total Farmers', val: farmersLoading ? '—' : total, sub: 'Registered',    color: '#1a56db' },
            { label: 'Compliant',     val: farmersLoading ? '—' : compliant, sub: `${pct}% verified`, color: '#15803d' },
            { label: 'Scanning',      val: farmersLoading ? '—' : pending,   sub: 'Awaiting',   color: '#d97706' },
            { label: 'At Risk',       val: farmersLoading ? '—' : atRisk,    sub: 'Attention',  color: '#c2410c' },
            { label: 'Total Land',    val: farmersLoading ? '—' : `${totalHa.toFixed(1)} ha`, sub: 'Monitored', color: '#7c3aed' },
          ].map(k => (
            <div key={k.label} style={{ ...C, padding: '12px 14px' }}>
              {farmersLoading
                ? <><Skel h={22} w="55%" /><div style={{ marginTop: 5 }}><Skel h={10} w="70%" /></div></>
                : <>
                  <p style={{ margin: '0 0 1px', fontSize: 20, fontWeight: 800, color: k.color, letterSpacing: '-0.02em' }}>{k.val}</p>
                  <p style={{ margin: '0 0 1px', fontSize: 10, fontWeight: 600, color: '#374151' }}>{k.label}</p>
                  <p style={{ margin: 0, fontSize: 9, color: '#94a3b8' }}>{k.sub}</p>
                </>
              }
            </div>
          ))}
        </div>

        {/* ── Map + Satellite sidebar ─────────────────────────────────────────── */}
        <div id="nx-map-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16 }}>
          {/* Map */}
          <div>
            <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, color: '#0f172a' }}>Farm plot locations</p>
            <FarmerMap
              farmers={filtered}
              height={420}
              selectedFarmerId={selectedFarmer?.id ?? null}
              onFarmerClick={(f) => setSelectedFarmer(f as Farmer)}
            />
          </div>

          {/* Right sidebar — satellite + selected card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SatelliteStatusCard
              farmers={farmers}
              loading={farmersLoading}
              lastUpdate={lastUpdate}
              onRunChecks={runAllChecks}
              runningChecks={runningChecks}
            />
            {selectedFarmer && (
              <div style={{ ...C, padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#0f172a' }}>Selected farm</p>
                  <button onClick={() => setSelectedFarmer(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: 0 }}>×</button>
                </div>
                <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{selectedFarmer.farmer_name}</p>
                {(() => {
                  const cfg = SC[selectedFarmer.satellite_status] ?? SC.pending;
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: cfg.bg, borderRadius: 7 }}>
                        <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot }} />
                        <span style={{ fontSize: 11, fontWeight: 600, color: cfg.text }}>{cfg.label}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.7 }}>
                        <div>📍 {[selectedFarmer.village, selectedFarmer.district, selectedFarmer.state].filter(Boolean).join(', ') || '—'}</div>
                        <div>🌱 {selectedFarmer.land_area_hectares} ha · {selectedFarmer.crop_type || '—'}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => router.push(`/farmers/${selectedFarmer.id}`)}
                          style={{ flex: 1, background: '#0f172a', border: 'none', borderRadius: 8, padding: '7px', fontSize: 11, fontWeight: 600, color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                          Plot &amp; Boundary →
                        </button>
                        <button onClick={() => router.push(`/shipments/${selectedFarmer.shipment_id}`)}
                          style={{ flex: 1, background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 8, padding: '7px', fontSize: 11, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit' }}>
                          Shipment →
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* ── Farmer table / card list ─────────────────────────────────────────── */}
        <div style={{ ...C, overflow: 'hidden' }}>

          {/* Table toolbar */}
          <div id="nx-table-toolbar" style={{ padding: '12px 20px', borderBottom: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
              All farmers {filtered.length !== total && <span style={{ fontWeight: 400, color: '#94a3b8' }}>({filtered.length} of {total})</span>}
            </p>
            <div id="nx-table-filters" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Inline search (desktop) */}
              <div id="nx-desk-search" style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
                <input
                  placeholder="Search name, village…"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ padding: '6px 10px 6px 30px', border: '1px solid #e4eaf4', borderRadius: 8, fontSize: 12, color: '#374151', outline: 'none', width: 170, background: '#f8fafc', fontFamily: 'inherit' }}
                />
              </div>
              {/* Status filters */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: 'All', count: total },
                  { key: 'compliant', label: 'Compliant', count: compliant },
                  { key: 'pending', label: 'Scanning', count: pending },
                  { key: 'risk', label: 'At Risk', count: atRisk },
                  { key: 'failed', label: 'Failed', count: failed },
                ].filter(f => f.count > 0 || f.key === 'all').map(f => (
                  <button key={f.key} onClick={() => setFilterStatus(f.key)}
                    style={{ fontSize: 11, fontWeight: 600, padding: '4px 9px', borderRadius: 7, border: '1px solid', cursor: 'pointer', transition: 'all 0.12s', fontFamily: 'inherit',
                      background: filterStatus === f.key ? '#1a56db' : '#f8fafc',
                      color: filterStatus === f.key ? '#fff' : '#64748b',
                      borderColor: filterStatus === f.key ? '#1a56db' : '#e4eaf4',
                    }}>
                    {f.label} ({f.count})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Desktop table ─────────────────────────────────────────── */}
          <div id="nx-desk-table">
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.4fr 65px 90px 105px', padding: '8px 20px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
              {['Farmer', 'Location', 'GPS', 'Area', 'Crop', 'Forest Check'].map(h => (
                <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
              ))}
            </div>

            {farmersLoading ? (
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[1,2,3,4,5].map(i => <Skel key={i} h={36} />)}
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '48px 20px', textAlign: 'center' }}>
                <div style={{ width: 56, height: 56, borderRadius: 16, background: '#f0f4ff', border: '1px solid #c7d7fd', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                  <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#1a56db" strokeWidth="1.6"><path d="M12 3C6.5 3 2 7 2 12s4.5 9 10 9c1.5 0 3-.3 4.3-.9"/><circle cx="17" cy="17" r="5"/><path d="M17 15v2l1 1"/></svg>
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>
                  {searchQuery || filterStatus !== 'all' ? 'No farmers match your filter' : 'No farmers yet'}
                </p>
                {!searchQuery && filterStatus === 'all' && (
                  <>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 14px' }}>Upload a CSV to import farmers</p>
                    <button onClick={() => router.push('/shipments/import')}
                      style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '9px 20px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(26,86,219,0.3)' }}>
                      Upload farmers →
                    </button>
                  </>
                )}
              </div>
            ) : filtered.map(farmer => {
              const isSelected = selectedFarmer?.id === farmer.id;
              const cfg = SC[farmer.satellite_status] ?? SC.pending;
              const isPending = farmer.satellite_status === 'pending';
              return (
                <div key={farmer.id} onClick={() => setSelectedFarmer(isSelected ? null : farmer)}
                  style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.4fr 65px 90px 105px', padding: '11px 20px', gap: 8, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s', background: isSelected ? '#eff6ff' : undefined }}
                  onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                  onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = isSelected ? '#eff6ff' : ''; }}>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{farmer.farmer_name}</p>
                    {farmer.deforestation_detected && <p style={{ margin: 0, fontSize: 10, color: '#b91c1c' }}>⚠ Deforestation</p>}
                  </div>
                  <span style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {[farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || '—'}
                  </span>
                  <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
                    {Number(farmer.gps_latitude).toFixed(3)}, {Number(farmer.gps_longitude).toFixed(3)}
                  </span>
                  <span style={{ fontSize: 12, color: '#475569' }}>
                    {farmer.land_area_hectares} ha
                    {Number(farmer.land_area_hectares || 0) > 4 && !(farmer as { geometry_geojson?: unknown }).geometry_geojson && (
                      <span style={{ display: 'block', fontSize: 9, fontWeight: 700, color: '#d97706' }}>Needs boundary</span>
                    )}
                  </span>
                  <span style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{farmer.crop_type || '—'}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {isPending ? (
                      <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8, flexShrink: 0 }}>
                        <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: cfg.dot, opacity: 0.4, animation: 'nx-ping 1.2s ease infinite' }} />
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot, display: 'inline-flex' }} />
                      </span>
                    ) : (
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                    )}
                    <span style={{ fontSize: 10, fontWeight: 600, color: cfg.text, background: cfg.bg, padding: '2px 6px', borderRadius: 6, whiteSpace: 'nowrap' }}>{cfg.label}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Mobile card list ─────────────────────────────────────────── */}
          <div id="nx-mob-cards" style={{ display: 'none' }}>
            {farmersLoading ? (
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[1,2,3].map(i => <Skel key={i} h={80} />)}
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '40px 16px', textAlign: 'center' }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="1.8"><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>
                  {searchQuery || filterStatus !== 'all' ? 'No results' : 'No farmers yet'}
                </p>
                {!searchQuery && filterStatus === 'all' && (
                  <button onClick={() => router.push('/shipments/import')}
                    style={{ marginTop: 12, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '9px 20px', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Upload farmers →
                  </button>
                )}
              </div>
            ) : filtered.map(farmer => {
              const cfg = SC[farmer.satellite_status] ?? SC.pending;
              const isPending = farmer.satellite_status === 'pending';
              const isSelected = selectedFarmer?.id === farmer.id;
              return (
                <div key={farmer.id}
                  onClick={() => setSelectedFarmer(isSelected ? null : farmer)}
                  style={{ padding: '13px 16px', borderBottom: '1px solid #f0f4ff', cursor: 'pointer', background: isSelected ? '#eff6ff' : '#fff', transition: 'background 0.1s' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                        {isPending ? (
                          <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8, flexShrink: 0 }}>
                            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: cfg.dot, opacity: 0.4, animation: 'nx-ping 1.2s ease infinite' }} />
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot, display: 'inline-flex' }} />
                          </span>
                        ) : (
                          <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                        )}
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {farmer.farmer_name}
                        </p>
                        {farmer.deforestation_detected && (
                          <span style={{ fontSize: 9, fontWeight: 700, color: '#b91c1c', background: '#fee2e2', padding: '1px 5px', borderRadius: 4, whiteSpace: 'nowrap' }}>⚠ Deforestation</span>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 12px', fontSize: 11, color: '#64748b' }}>
                        {[farmer.village, farmer.district, farmer.state].filter(Boolean).length > 0 && (
                          <span>📍 {[farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ')}</span>
                        )}
                        {farmer.land_area_hectares && <span>🌱 {farmer.land_area_hectares} ha</span>}
                        {farmer.crop_type && <span>{farmer.crop_type}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: cfg.text, background: cfg.bg, padding: '3px 8px', borderRadius: 7 }}>{cfg.label}</span>
                      <IcoChevRight />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-ping    { 75%,100% { transform: scale(2.2); opacity: 0; } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }

        /* === ≤1023px: tablet / sidebar gone === */
        @media (max-width: 1023px) {
          #nx-map-grid {
            grid-template-columns: 1fr !important;
          }
          #nx-farmers-kpi {
            grid-template-columns: repeat(3, 1fr) !important;
          }
        }

        /* === ≤767px: tablet portrait === */
        @media (max-width: 767px) {
          #nx-farmers-header { padding: 0 14px; }
          #nx-farmers-body   { padding: 14px 12px; }
          #nx-farmers-kpi    { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
          #nx-farmers-subtitle { display: none !important; }
          #nx-upload-label   { display: none !important; }
          #nx-search-toggle  { display: flex !important; }
          #nx-desk-search    { display: none !important; }
          #nx-desk-table     { display: none !important; }
          #nx-mob-cards      { display: block !important; }
          #nx-mob-search     { display: block !important; }
          #nx-table-filters  { gap: 5px !important; }
          #nx-table-toolbar  { padding: 10px 12px !important; }
        }

        /* === ≤479px: small phone === */
        @media (max-width: 479px) {
          #nx-farmers-kpi    { grid-template-columns: 1fr 1fr !important; }
          #nx-farmers-actions { gap: 5px !important; }
          #nx-farmers-header h1 { font-size: 13px !important; }
        }
      `}</style>
    </div>
  );
}
