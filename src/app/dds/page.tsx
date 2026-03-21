'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

interface DDSRecord {
  id: string;
  reference_number: string;
  hs_code: string;
  net_mass_kg: number;
  invoice_number: string;
  buyer_name: string;
  buyer_address: string;
  buyer_country: string;
  xml_content: string | null;
  status: string;
  shipment_id: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Inline SVG icons (no lucide-react dependency) ────────────────────────────
const IcoFile    = () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>;
const IcoPlus    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoDown    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IcoChevron = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>;
const IcoInfo    = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const IcoTrash   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6m4-6v6"/></svg>;
const IcoExtLink = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>;

// ─── Status config ─────────────────────────────────────────────────────────────
const STATUS: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  Draft:     { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', label: 'Draft' },
  Pending:   { bg: '#fff7ed', text: '#c2410c', dot: '#f97316', label: 'Pending' },
  Submitted: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', label: 'Submitted' },
  Approved:  { bg: '#eff6ff', text: '#1d4ed8', dot: '#3b82f6', label: 'Approved' },
  Rejected:  { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444', label: 'Rejected' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS[status] ?? STATUS.Draft;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: cfg.bg, fontSize: 11, fontWeight: 700, color: cfg.text, whiteSpace: 'nowrap' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}

export default function DDSPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [list, setList] = useState<DDSRecord[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('dds_submissions')
      .select('*')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (e) setError(e.message);
    else setList(data ?? []);
    setFetching(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  async function deleteRecord(id: string) {
    if (!confirm('Delete this DDS submission? This cannot be undone.')) return;
    setDeleting(id);
    await supabase.from('dds_submissions')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);
    setList(l => l.filter(r => r.id !== id));
    setDeleting(null);
  }

  function downloadXML(record: DDSRecord) {
    if (!record.xml_content) return;
    const blob = new Blob([record.xml_content], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.reference_number}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const counts = {
    total:     list.length,
    submitted: list.filter(d => d.status === 'Submitted' || d.status === 'Approved').length,
    pending:   list.filter(d => d.status === 'Pending' || d.status === 'Draft').length,
    withXml:   list.filter(d => !!d.xml_content).length,
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'spin .7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <IcoFile />
            </div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>Due Diligence Statements</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>EUDR compliance filing for EU TRACES NT</p>
            </div>
          </div>
          <button onClick={() => router.push('/dds/new')}
            style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 12px rgba(26,86,219,0.35)', fontFamily: 'inherit' }}>
            <IcoPlus /> New DDS
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Info banner ─────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '14px 18px' }}>
          <div style={{ color: '#1a56db', flexShrink: 0, marginTop: 1 }}><IcoInfo /></div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', margin: '0 0 3px' }}>What is a DDS?</p>
            <p style={{ fontSize: 13, color: '#1d4ed8', margin: 0, lineHeight: 1.6 }}>
              A Due Diligence Statement is required under EU Regulation 2023/1115 for every regulated commodity shipment entering the EU.
              Generate the XML here and upload to <strong>EU TRACES NT</strong> before your shipment departs.
            </p>
          </div>
        </div>

        {/* ── Summary stats ───────────────────────────────────────────────────── */}
        {list.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
            {[
              { label: 'Total DDS', val: counts.total, color: '#1a56db', bg: '#eff6ff' },
              { label: 'Submitted / Approved', val: counts.submitted, color: '#16a34a', bg: '#f0fdf4' },
              { label: 'Draft / Pending', val: counts.pending, color: '#d97706', bg: '#fff7ed' },
              { label: 'XML Generated', val: counts.withXml, color: '#7c3aed', bg: '#f5f3ff' },
            ].map(s => (
              <div key={s.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 20px' }}>
                <div style={{ fontSize: 26, fontWeight: 800, color: s.color, lineHeight: 1, marginBottom: 4 }}>{s.val}</div>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── Error state ─────────────────────────────────────────────────────── */}
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#b91c1c', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Failed to load: {error}</span>
            <button onClick={load} style={{ fontSize: 12, color: '#1a56db', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Retry →</button>
          </div>
        )}

        {/* ── Table ───────────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>

          {/* Table toolbar */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#374151', margin: 0 }}>
              {fetching ? 'Loading…' : `${list.length} submission${list.length !== 1 ? 's' : ''}`}
            </p>
            <a href="https://traces.ec.europa.eu" target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#1a56db', fontWeight: 600, textDecoration: 'none', padding: '6px 12px', border: '1px solid #bfdbfe', borderRadius: 8, background: '#eff6ff' }}>
              Open TRACES NT <IcoExtLink />
            </a>
          </div>

          {fetching ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 52, background: '#f8faff', borderRadius: 8, animation: 'pulse 1.5s ease infinite' }} />)}
              <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
            </div>
          ) : list.length === 0 ? (
            /* Empty state */
            <div style={{ padding: '56px 24px', textAlign: 'center' }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#94a3b8' }}>
                <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
              </div>
              <p style={{ fontSize: 15, fontWeight: 700, color: '#374151', margin: '0 0 6px' }}>No DDS submissions yet</p>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 20px', lineHeight: 1.6 }}>
                Create your first Due Diligence Statement linked to a verified shipment.<br />
                The XML will be generated automatically for EU TRACES NT upload.
              </p>
              <button onClick={() => router.push('/dds/new')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                <IcoPlus /> Create first DDS
              </button>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f8faff' }}>
                    {['Reference', 'Buyer', 'HS Code', 'Mass (kg)', 'Status', 'XML', 'Date', ''].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap', borderBottom: '1px solid #e2e8f0' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.map((d, idx) => (
                    <tr key={d.id}
                      style={{ borderBottom: idx < list.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8faff'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>

                      {/* Reference */}
                      <td style={{ padding: '13px 16px' }}>
                        <p style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a', margin: 0, fontSize: 13 }}>{d.reference_number}</p>
                        {d.invoice_number && <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>INV: {d.invoice_number}</p>}
                      </td>

                      {/* Buyer */}
                      <td style={{ padding: '13px 16px' }}>
                        <p style={{ fontWeight: 600, color: '#374151', margin: 0 }}>{d.buyer_name}</p>
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {d.buyer_country}{d.buyer_address ? ` · ${d.buyer_address}` : ''}
                        </p>
                      </td>

                      {/* HS Code */}
                      <td style={{ padding: '13px 16px', fontFamily: 'monospace', color: '#475569' }}>
                        {d.hs_code || '—'}
                      </td>

                      {/* Mass */}
                      <td style={{ padding: '13px 16px', color: '#475569', textAlign: 'right' }}>
                        {d.net_mass_kg > 0 ? Number(d.net_mass_kg).toLocaleString('en-IN') + ' kg' : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '13px 16px' }}>
                        <StatusBadge status={d.status} />
                      </td>

                      {/* XML indicator */}
                      <td style={{ padding: '13px 16px', textAlign: 'center' }}>
                        {d.xml_content ? (
                          <button onClick={e => { e.stopPropagation(); downloadXML(d); }}
                            title="Download XML"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 7, color: '#16a34a', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                            <IcoDown /> XML
                          </button>
                        ) : (
                          <span style={{ fontSize: 11, color: '#cbd5e1' }}>Not generated</span>
                        )}
                      </td>

                      {/* Date */}
                      <td style={{ padding: '13px 16px', fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '13px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                          {(d.status === 'Draft' || d.status === 'Pending') && (
                            <button onClick={e => { e.stopPropagation(); deleteRecord(d.id); }}
                              disabled={deleting === d.id}
                              title="Delete"
                              style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', padding: 4, opacity: deleting === d.id ? 0.4 : 1 }}>
                              <IcoTrash />
                            </button>
                          )}
                          <button onClick={() => router.push(`/dds/${d.id}`)}
                            style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
                            <IcoChevron />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── TRACES NT CTA — only show when there's XML ready ──────────────── */}
        {counts.withXml > 0 && (
          <div style={{ background: 'linear-gradient(135deg,#0d1f4e,#162d75)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: 16, padding: '20px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 4px' }}>
                {counts.withXml} DDS XML file{counts.withXml !== 1 ? 's' : ''} ready for TRACES NT
              </p>
              <p style={{ fontSize: 12, color: '#93c5fd', margin: 0, lineHeight: 1.5 }}>
                Download the XML from any DDS row above, then upload to the EU TRACES NT portal to complete your filing.
              </p>
            </div>
            <a href="https://traces.ec.europa.eu" target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 10, fontSize: 13, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', boxShadow: '0 2px 12px rgba(26,86,219,0.4)' }}>
              Open EU TRACES NT <IcoExtLink />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
