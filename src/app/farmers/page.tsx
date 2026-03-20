'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import dynamic from 'next/dynamic';
import { useRealtimeSatellite, FarmerStatus } from '@/hooks/useRealtimeSatellite';
import { supabase } from '@/lib/supabase';

// Dynamically import map + status card to avoid SSR issues
const FarmMap = dynamic(() => import('@/components/FarmMap'), { ssr: false, loading: () => (
  <div style={{ height: 500, background: '#f0f4ff', borderRadius: 12, border: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite', margin: '0 auto 10px' }} />
      <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>Loading map…</p>
    </div>
  </div>
)});

const SatelliteStatusCard = dynamic(() => import('@/components/SatelliteStatusCard'), { ssr: false });

export default function FarmersPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerStatus | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [runningChecks, setRunningChecks] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { if (!loading && !user) router.push('/'); }, [user, loading, router]);

  const { farmers, loading: farmersLoading, lastUpdate, refresh } = useRealtimeSatellite({
    userId: user?.id ?? '',
  });

  async function runAllChecks() {
    if (!user?.id) return;
    setRunningChecks(true);
    try {
      // Run checks for each shipment that has pending farmers
      const pendingShipments = [...new Set(
        farmers.filter(f => f.satellite_status === 'pending').map(f => f.shipment_id)
      )];
      await Promise.all(
        pendingShipments.map(sid =>
          supabase.rpc('trigger_shipment_satellite_checks', {
            p_shipment_id: sid, p_user_id: user.id,
          })
        )
      );
      await refresh();
    } catch (e) { console.error(e); }
    finally { setRunningChecks(false); }
  }

  const filteredFarmers = farmers.filter(f => {
    const matchStatus = filterStatus === 'all' || f.satellite_status === filterStatus;
    const matchSearch = !searchQuery || f.farmer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.village ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.district ?? '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 36, height: 36, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
    </div>
  );
  if (!user) return null;

  const total     = farmers.length;
  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const pending   = farmers.filter(f => f.satellite_status === 'pending').length;
  const atRisk    = farmers.filter(f => f.satellite_status === 'risk').length;
  const totalHa   = farmers.reduce((s, f) => s + Number(f.land_area_hectares || 0), 0);
  const pct       = total > 0 ? Math.round((compliant / total) * 100) : 0;

  const statusFilters = [
    { key: 'all',      label: 'All',       count: total },
    { key: 'compliant',label: 'Compliant', count: compliant },
    { key: 'pending',  label: 'Pending',   count: pending },
    { key: 'risk',     label: 'At Risk',   count: atRisk },
    { key: 'failed',   label: 'Failed',    count: farmers.filter(f => f.satellite_status === 'failed').length },
  ];

  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* Topbar */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>Farmers & Farm Map</h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>
            {total} farmers · {totalHa.toFixed(1)} ha · {pct}% compliant
            {lastUpdate && <span> · Live updates active</span>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {pending > 0 && (
            <button onClick={runAllChecks} disabled={runningChecks}
              style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 9, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: runningChecks ? 'wait' : 'pointer', boxShadow: '0 2px 8px rgba(26,86,219,0.22)' }}>
              {runningChecks
                ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Running…</>
                : <>🛰️ Run {pending} checks</>
              }
            </button>
          )}
          <button onClick={() => router.push('/shipments')}
            style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '8px 16px', fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
            + Upload CSV
          </button>
        </div>
      </header>

      <div style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* KPI strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
          {[
            { label: 'Total Farmers',  val: total,    sub: 'Registered',          color: '#1a56db', bg: '#eff6ff' },
            { label: 'Compliant',      val: compliant, sub: `${pct}% verified`,   color: '#15803d', bg: '#f0fdf4' },
            { label: 'Pending',        val: pending,   sub: 'Awaiting check',      color: '#1d4ed8', bg: '#dbeafe' },
            { label: 'At Risk',        val: atRisk,    sub: 'Need attention',       color: '#c2410c', bg: '#ffedd5' },
            { label: 'Total Land',     val: `${totalHa.toFixed(1)} ha`, sub: 'Area tracked', color: '#7c3aed', bg: '#faf5ff' },
          ].map(k => (
            <div key={k.label} style={{ ...C, padding: '14px 16px' }}>
              <p style={{ margin: '0 0 1px', fontSize: 22, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em' }}>{k.val}</p>
              <p style={{ margin: '0 0 1px', fontSize: 11, fontWeight: 600, color: '#374151' }}>{k.label}</p>
              <p style={{ margin: 0, fontSize: 10, color: '#94a3b8' }}>{k.sub}</p>
            </div>
          ))}
        </div>

        {/* Map + Satellite status side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16 }}>

          {/* Map */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>Farm plot locations</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {lastUpdate && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#1a56db', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 7, padding: '3px 8px' }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#1a56db', animation: pending > 0 ? 'nx-ping 1.5s infinite' : 'none' }} />
                    Realtime
                  </div>
                )}
              </div>
            </div>
            <FarmMap
              farmers={filteredFarmers}
              height={500}
              selectedFarmerId={selectedFarmer?.id}
              onFarmerClick={setSelectedFarmer}
            />
          </div>

          {/* Satellite status card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <SatelliteStatusCard
              farmers={farmers}
              loading={farmersLoading}
              lastUpdate={lastUpdate}
              onRunChecks={runAllChecks}
              runningChecks={runningChecks}
            />

            {/* Selected farmer detail */}
            {selectedFarmer && (
              <div style={{ ...C, padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#0f172a' }}>Selected farm</p>
                  <button onClick={() => setSelectedFarmer(null)} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 16 }}>×</button>
                </div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{selectedFarmer.farmer_name}</p>
                <div style={{ fontSize: 11, color: '#64748b', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span>📍 {[selectedFarmer.village, selectedFarmer.district, selectedFarmer.state].filter(Boolean).join(', ')}</span>
                  <span>🌱 {selectedFarmer.land_area_hectares} ha · {selectedFarmer.crop_type || '—'}</span>
                  <span style={{ fontFamily: 'monospace', fontSize: 10 }}>
                    {Number(selectedFarmer.gps_latitude).toFixed(5)}, {Number(selectedFarmer.gps_longitude).toFixed(5)}
                  </span>
                </div>
                <button
                  onClick={() => router.push(`/shipments/${selectedFarmer.shipment_id}`)}
                  style={{ marginTop: 10, width: '100%', background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 8, padding: '7px', fontSize: 11, fontWeight: 600, color: '#1a56db', cursor: 'pointer' }}>
                  View shipment →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Farmer list table */}
        <div style={{ ...C, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a' }}>All farmers</p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Search */}
              <input
                placeholder="Search name, village…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ padding: '6px 12px', border: '1px solid #e4eaf4', borderRadius: 8, fontSize: 12, color: '#374151', outline: 'none', width: 180, background: '#f8fafc' }}
              />
              {/* Status filters */}
              <div style={{ display: 'flex', gap: 4 }}>
                {statusFilters.filter(f => f.count > 0 || f.key === 'all').map(f => (
                  <button key={f.key} onClick={() => setFilterStatus(f.key)}
                    style={{ fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 7, border: '1px solid', cursor: 'pointer', transition: 'all 0.12s',
                      background: filterStatus === f.key ? '#1a56db' : '#f8fafc',
                      color: filterStatus === f.key ? '#fff' : '#64748b',
                      borderColor: filterStatus === f.key ? '#1a56db' : '#e4eaf4',
                    }}>
                    {f.label} {f.count > 0 && <span style={{ opacity: 0.75 }}>({f.count})</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table header */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 70px 70px 100px', padding: '8px 20px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
            {['Farmer', 'Location', 'GPS', 'Area', 'Crop', 'Satellite'].map(h => (
              <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
            ))}
          </div>

          {farmersLoading ? (
            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3,4,5].map(i => <div key={i} style={{ height: 36, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', borderRadius: 6, animation: 'nx-shimmer 1.4s ease infinite' }} />)}
            </div>
          ) : filteredFarmers.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 38, marginBottom: 8 }}>🌱</div>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: '0 0 4px' }}>
                {searchQuery || filterStatus !== 'all' ? 'No farmers match your filter' : 'No farmers yet'}
              </p>
              {!searchQuery && filterStatus === 'all' && (
                <>
                  <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 14px' }}>Upload a CSV to bulk-import farmers with GPS coordinates</p>
                  <button onClick={() => router.push('/shipments')} style={{ background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                    Upload farmers →
                  </button>
                </>
              )}
            </div>
          ) : (
            filteredFarmers.map(farmer => {
              const isSelected = selectedFarmer?.id === farmer.id;
              const statusCfg: Record<string, { bg: string; text: string; dot: string }> = {
                compliant: { bg: '#dcfce7', text: '#15803d', dot: '#22c55e' },
                risk:      { bg: '#ffedd5', text: '#c2410c', dot: '#f97316' },
                failed:    { bg: '#fee2e2', text: '#b91c1c', dot: '#ef4444' },
                pending:   { bg: '#dbeafe', text: '#1d4ed8', dot: '#60a5fa' },
              };
              const cfg = statusCfg[farmer.satellite_status] ?? statusCfg.pending;
              return (
                <div key={farmer.id}
                  onClick={() => setSelectedFarmer(isSelected ? null : farmer)}
                  style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 70px 70px 100px', padding: '11px 20px', gap: 8, borderBottom: '1px solid #f8fafc', cursor: 'pointer', alignItems: 'center', transition: 'background 0.1s', background: isSelected ? '#f0f4ff' : undefined }}
                  onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                  onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = ''; }}
                >
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{farmer.farmer_name}</p>
                    {farmer.deforestation_detected && <p style={{ margin: 0, fontSize: 10, color: '#b91c1c' }}>⚠ Deforestation detected</p>}
                  </div>
                  <span style={{ fontSize: 11, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {[farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || '—'}
                  </span>
                  <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>
                    {Number(farmer.gps_latitude).toFixed(3)}, {Number(farmer.gps_longitude).toFixed(3)}
                  </span>
                  <span style={{ fontSize: 12, color: '#475569' }}>{farmer.land_area_hectares} ha</span>
                  <span style={{ fontSize: 11, color: '#475569' }}>{farmer.crop_type || '—'}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {farmer.satellite_status === 'pending' ? (
                      <span style={{ position: 'relative', display: 'inline-flex', width: 8, height: 8 }}>
                        <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: cfg.dot, opacity: 0.4, animation: 'nx-ping 1.2s ease infinite' }} />
                        <span style={{ position: 'relative', width: 8, height: 8, borderRadius: '50%', background: cfg.dot }} />
                      </span>
                    ) : (
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
                    )}
                    <span style={{ fontSize: 10, fontWeight: 600, color: cfg.text, background: cfg.bg, padding: '2px 6px', borderRadius: 7 }}>
                      {farmer.satellite_status === 'pending' ? 'Scanning' : farmer.satellite_status.charAt(0).toUpperCase() + farmer.satellite_status.slice(1)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-ping    { 75%,100% { transform: scale(2.2); opacity: 0; } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
