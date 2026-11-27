'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

interface Shipment {
  id: string; shipment_name: string; product_type: string; destination_country: string;
  status: string; payment_status: string; farmer_count: number; total_land_area: number;
  compliance_score: number | null; risk_level: string | null; created_at: string; pdf_url: string | null;
}

// ─── Inline SVG icons (no lucide-react) ──────────────────────────────────────
const IcoPlus    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoSearch  = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoUp      = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoChev    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>;
const IcoShip    = () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
const IcoOk      = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoClock   = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const IcoFile    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>;
const IcoErr     = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IcoFarmer  = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>;

const STATUS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  draft:      { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
  processing: { bg: '#eff6ff', text: '#1d4ed8', dot: '#3b82f6', border: '#bfdbfe' },
  completed:  { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', border: '#bbf7d0' },
  paid:       { bg: '#f5f3ff', text: '#6d28d9', dot: '#a855f7', border: '#e9d5ff' },
};
function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS[status] ?? STATUS.draft;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: cfg.bg, border: `1px solid ${cfg.border}`, fontSize: 11, fontWeight: 700, color: cfg.text, whiteSpace: 'nowrap', textTransform: 'capitalize' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />{status}
    </span>
  );
}

function ComplianceBar({ score }: { score: number | null }) {
  if (score === null) return <span style={{ fontSize: 11, color: '#94a3b8' }}>—</span>;
  const color = score >= 80 ? '#22c55e' : score >= 50 ? '#f97316' : '#ef4444';
  const bg    = score >= 80 ? '#dcfce7' : score >= 50 ? '#ffedd5' : '#fee2e2';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 90 }}>
      <div style={{ flex: 1, height: 5, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${score}%`, background: color, borderRadius: 99, transition: 'width 0.6s ease' }} />
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color, background: bg, padding: '1px 6px', borderRadius: 6, flexShrink: 0 }}>{score}%</span>
    </div>
  );
}

export default function ShipmentsListPage() {
  const router = useRouter();
  const { user } = useApp();
  const [shipments, setShipments]   = useState<Shipment[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [search, setSearch]         = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => { if (user === null) router.push('/login'); }, [user, router]);

  const loadShipments = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true); setError(null);
    const { data, error: e } = await supabase.from('shipments').select('id,shipment_name,product_type,destination_country,status,payment_status,farmer_count,total_land_area,compliance_score,risk_level,created_at,pdf_url').eq('user_id', user.id).is('deleted_at', null).order('created_at', { ascending: false });
    if (e) setError(e.message);
    else setShipments(data ?? []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { loadShipments(); }, [loadShipments]);

  const filtered = shipments.filter(s => {
    const matchSearch = !search ||
      (s.shipment_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (s.destination_country ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (s.product_type ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total:      shipments.length,
    completed:  shipments.filter(s => s.status === 'completed' || s.status === 'paid').length,
    processing: shipments.filter(s => s.status === 'processing').length,
    draft:      shipments.filter(s => s.status === 'draft').length,
    avgScore:   shipments.length ? Math.round(shipments.filter(s => s.compliance_score !== null).reduce((a, s) => a + (s.compliance_score ?? 0), 0) / (shipments.filter(s => s.compliance_score !== null).length || 1)) : 0,
  };

  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div id="nx-list-header" style={{ maxWidth: 1280, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <IcoShip />
            </div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>Shipments</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Export batches and EU readiness</p>
            </div>
          </div>
          <div id="nx-list-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => router.push('/shipments/import')}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#bfdbfe'; (e.currentTarget as HTMLButtonElement).style.background = '#f8faff'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; (e.currentTarget as HTMLButtonElement).style.background = '#fff'; }}>
              <IcoUp /><span className="nx-list-btn-label"> Bulk CSV Upload</span>
            </button>
            <button onClick={() => router.push('/shipments/new')}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.35)', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(26,86,219,0.5)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 12px rgba(26,86,219,0.35)'; }}>
              <IcoPlus /><span className="nx-list-btn-label"> New Shipment</span>
            </button>
          </div>
        </div>
      </div>

      <div id="nx-list-pad" style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Stats strip ──────────────────────────────────────────── */}
        <div id="nx-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
          {[
            { label: 'Total Shipments', val: stats.total,      color: '#1a56db', bg: '#eff6ff', icon: <IcoShip /> },
            { label: 'Completed',       val: stats.completed,  color: '#16a34a', bg: '#f0fdf4', icon: <IcoOk /> },
            { label: 'Processing',      val: stats.processing, color: '#0ea5e9', bg: '#ecfeff', icon: <IcoClock /> },
            { label: 'Draft',           val: stats.draft,      color: '#64748b', bg: '#f1f5f9', icon: <IcoFile /> },
            { label: 'Avg Compliance',  val: `${stats.avgScore}%`, color: stats.avgScore >= 80 ? '#16a34a' : '#d97706', bg: stats.avgScore >= 80 ? '#f0fdf4' : '#fff7ed', icon: <IcoOk /> },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, flexShrink: 0 }}>{s.icon}</div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 20, fontWeight: 800, color: s.color, margin: 0, lineHeight: 1 }}>{s.val}</p>
                <p style={{ fontSize: 11, color: '#64748b', margin: '3px 0 0', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Search + Filter ──────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
            <input type="text" placeholder="Search by name, product, or destination…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 14px 10px 40px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
          </div>
          <div style={{ display: 'flex', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 11, padding: 3, gap: 2, flexShrink: 0 }}>
            {['all', 'draft', 'processing', 'completed'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                style={{ padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, textTransform: 'capitalize', fontFamily: 'inherit', transition: 'all 0.15s', background: statusFilter === s ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: statusFilter === s ? '#fff' : '#64748b', boxShadow: statusFilter === s ? '0 1px 6px rgba(26,86,219,0.3)' : 'none' }}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* ── Error ────────────────────────────────────────────────── */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#b91c1c' }}>
            <IcoErr /><span>{error}</span>
            <button onClick={loadShipments} style={{ marginLeft: 'auto', fontSize: 12, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Retry →</button>
          </div>
        )}

        {/* ── Table ────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 56, background: '#f8faff', borderRadius: 8, animation: 'nx-pulse 1.5s ease infinite' }} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ width: 60, height: 60, borderRadius: 18, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: '#94a3b8' }}><IcoShip /></div>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>{search || statusFilter !== 'all' ? 'No matching shipments' : 'No shipments yet'}</p>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 22px', lineHeight: 1.6 }}>{search ? `No results for "${search}". Try a different search.` : 'Create your first shipment to begin EUDR compliance verification.'}</p>
              {!search && statusFilter === 'all' && (
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={() => router.push('/shipments/import')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                    <IcoUp /> Bulk CSV Upload
                  </button>
                  <button onClick={() => router.push('/shipments/new')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                    <IcoPlus /> Create First Shipment
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8faff', borderBottom: '1px solid #e2e8f0' }}>
                      {['Shipment', 'Destination', 'Farmers', 'Land Area', 'Compliance', 'Status', 'Date', ''].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, idx) => (
                      <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                        style={{ borderBottom: idx < filtered.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8faff'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                        <td style={{ padding: '14px 16px' }}>
                          <p style={{ fontWeight: 700, color: '#0f172a', margin: 0, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>{s.shipment_name}</p>
                          <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>{s.product_type}</p>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569', fontWeight: 500, whiteSpace: 'nowrap' }}>{s.destination_country}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                            <div style={{ color: '#94a3b8' }}><IcoFarmer /></div>
                            <span style={{ fontWeight: 700, color: '#374151' }}>{s.farmer_count}</span>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569', whiteSpace: 'nowrap' }}>
                          {s.total_land_area > 0 ? `${Number(s.total_land_area).toFixed(1)} ha` : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                        <td style={{ padding: '14px 16px', minWidth: 120 }}><ComplianceBar score={s.compliance_score} /></td>
                        <td style={{ padding: '14px 16px' }}><StatusBadge status={s.status} /></td>
                        <td style={{ padding: '14px 16px', fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                            {s.farmer_count === 0 ? (
                              <button onClick={e => { e.stopPropagation(); router.push(`/shipments/import?shipment=${s.id}`); }}
                                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 7, fontSize: 11, fontWeight: 600, color: '#475569', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                                + Add Farms
                              </button>
                            ) : (
                              <button onClick={e => { e.stopPropagation(); router.push(`/dds/new?shipment_id=${s.id}`); }} title="Create EU Filing"
                                style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 7, fontSize: 11, fontWeight: 700, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                                <IcoFile /> EU Filing
                              </button>
                            )}
                            <div style={{ color: '#94a3b8' }}><IcoChev /></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: '10px 20px', background: '#f8faff', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>{filtered.length} of {shipments.length} shipment{shipments.length !== 1 ? 's' : ''}{(search || statusFilter !== 'all') ? ' (filtered)' : ''}</p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Total land: <strong>{shipments.reduce((a, s) => a + (Number(s.total_land_area) || 0), 0).toFixed(1)} ha</strong> · Total farmers: <strong>{shipments.reduce((a, s) => a + (s.farmer_count || 0), 0)}</strong></p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ══ ENTERPRISE RESPONSIVE CSS — 5 breakpoints ═══════════ */}
      <style>{`
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-list-pad { padding: 28px 40px !important; }
        }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-list-pad  { padding: 16px 20px !important; }
          #nx-stats-grid { grid-template-columns: repeat(3,1fr) !important; }
          div[style*="padding: '0 32px'"]:first-of-type { padding: 0 20px !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-list-pad   { padding: 12px 14px !important; gap: 12px !important; }
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; }
          #nx-list-header { height: auto !important; flex-direction: column !important; align-items: flex-start !important; padding: 12px 0 !important; gap: 10px !important; }
          #nx-list-actions { width: 100% !important; }
          #nx-list-actions button { flex: 1 !important; justify-content: center !important; }
          div[style*="padding: '0 32px'"]:first-of-type { padding: 0 14px !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          .nx-list-btn-label { display: none !important; }
          #nx-list-pad { padding: 10px 12px !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-list-pad { padding: 8px 10px !important; }
        }
      `}</style>
    </div>
  );
}
