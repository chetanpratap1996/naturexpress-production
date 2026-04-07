'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

interface DDSSubmission {
  id: string;
  reference_number: string;
  hs_code: string;
  net_mass_kg: number;
  invoice_number: string | null;
  buyer_name: string;
  buyer_country: string;
  xml_content: string | null;
  status: string;
  shipment_id: string | null;
  created_at: string;
  updated_at: string;
}

// ─── SVG icons ───────────────────────────────────────────────────────────────
const IcoPlus    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoDown    = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IcoChev    = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>;
const IcoTrash   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const IcoDoc     = () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg>;
const IcoXml     = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
const IcoGlobe   = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>;
const IcoCheck   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoSearch  = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoExtLink = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>;

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_CFG: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  Draft:     { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
  Pending:   { bg: '#fff7ed', text: '#c2410c', dot: '#f97316', border: '#fde68a' },
  Submitted: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', border: '#bbf7d0' },
  Approved:  { bg: '#eff6ff', text: '#1d4ed8', dot: '#3b82f6', border: '#bfdbfe' },
  Rejected:  { bg: '#fef2f2', text: '#b91c1c', dot: '#ef4444', border: '#fecaca' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.Draft;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: cfg.bg, border: `1px solid ${cfg.border}`, fontSize: 11, fontWeight: 700, color: cfg.text, whiteSpace: 'nowrap' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {status}
    </span>
  );
}

export default function DDSListPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [submissions, setSubmissions] = useState<DDSSubmission[]>([]);
  const [fetching, setFetching]       = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleting, setDeleting]       = useState<string | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const loadDDS = useCallback(async () => {
    if (!user?.id) return;
    const uid = user.id;
    setFetching(true);
    const { data } = await supabase
      .from('dds_submissions')
      .select('id,reference_number,hs_code,net_mass_kg,invoice_number,buyer_name,buyer_country,xml_content,status,shipment_id,created_at,updated_at')
      .eq('user_id', uid)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    setSubmissions(data ?? []);
    setFetching(false);
  }, [user?.id]);

  useEffect(() => { loadDDS(); }, [loadDDS]);

  function downloadXML(xml: string, refNum: string) {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${refNum}.xml`; a.click();
    URL.revokeObjectURL(url);
  }

  async function softDelete(id: string) {
    if (!user?.id) return;
    const uid = user.id;
    if (!confirm('Delete this DDS submission? This action can be undone by support.')) return;
    setDeleting(id);
    await supabase.from('dds_submissions')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id).eq('user_id', uid);
    supabase.from('audit_log').insert({
      user_id: uid, action: 'DDS_DELETED', table_name: 'dds_submissions', record_id: id,
    }).then(() => {});
    setSubmissions(prev => prev.filter(s => s.id !== id));
    setDeleting(null);
  }

  const filtered = submissions.filter(s => {
    const matchSearch = !search ||
      s.reference_number.toLowerCase().includes(search.toLowerCase()) ||
      s.buyer_name.toLowerCase().includes(search.toLowerCase()) ||
      s.hs_code.toLowerCase().includes(search.toLowerCase()) ||
      (s.invoice_number ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const xmlCount = submissions.filter(s => !!s.xml_content).length;
  const stats = {
    total:     submissions.length,
    approved:  submissions.filter(s => s.status === 'Submitted' || s.status === 'Approved').length,
    drafts:    submissions.filter(s => s.status === 'Draft' || s.status === 'Pending').length,
    xml:       xmlCount,
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8faff' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }}/>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div id="nx-dds-header" style={{ maxWidth: 1280, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <IcoDoc />
            </div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>DDS Submissions</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Due Diligence Statements for EUDR TRACES NT filing</p>
            </div>
          </div>
          <button onClick={() => router.push('/dds/new')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 12px rgba(26,86,219,0.35)', transition: 'all 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(26,86,219,0.5)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 12px rgba(26,86,219,0.35)'; }}>
            <IcoPlus /><span id="nx-dds-new-label"> New DDS</span>
          </button>
        </div>
      </div>

      <div id="nx-dds-pad" style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Stats strip ──────────────────────────────────────────────────── */}
        <div id="nx-dds-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[
            { label: 'Total DDS',          val: stats.total,    color: '#1a56db', bg: '#eff6ff', icon: <IcoDoc /> },
            { label: 'Submitted/Approved',  val: stats.approved, color: '#16a34a', bg: '#f0fdf4', icon: <IcoCheck /> },
            { label: 'Draft/Pending',       val: stats.drafts,   color: '#d97706', bg: '#fff7ed', icon: <IcoDoc /> },
            { label: 'XML Generated',       val: stats.xml,      color: '#7c3aed', bg: '#f5f3ff', icon: <IcoXml /> },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, flexShrink: 0 }}>{s.icon}</div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: 0, lineHeight: 1 }}>{s.val}</p>
                <p style={{ fontSize: 11, color: '#64748b', margin: '3px 0 0', fontWeight: 500 }}>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Search + Filter ───────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
            <input type="text" placeholder="Search by reference, buyer, HS code…" value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 14px 10px 40px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }}/>
          </div>
          <div style={{ display: 'flex', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 11, padding: 3, gap: 2, flexShrink: 0 }}>
            {['all', 'Draft', 'Pending', 'Submitted', 'Approved', 'Rejected'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                style={{ padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s', background: statusFilter === s ? 'linear-gradient(135deg,#1a56db,#3b82f6)' : 'transparent', color: statusFilter === s ? '#fff' : '#64748b', boxShadow: statusFilter === s ? '0 1px 6px rgba(26,86,219,0.3)' : 'none' }}>
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>
        </div>

        {/* ── Table ─────────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          {fetching ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 56, background: '#f8faff', borderRadius: 8, animation: 'nx-pulse 1.5s ease infinite' }}/>)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: 18, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: '#94a3b8' }}><IcoDoc /></div>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>
                {search || statusFilter !== 'all' ? 'No matching DDS submissions' : 'No DDS submissions yet'}
              </p>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 22px', lineHeight: 1.6 }}>
                {search ? `No results for "${search}". Try a different search.` : 'Create your first Due Diligence Statement to begin the TRACES NT filing process.'}
              </p>
              {!search && statusFilter === 'all' && (
                <button onClick={() => router.push('/dds/new')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <IcoPlus /> Create First DDS
                </button>
              )}
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f8faff', borderBottom: '1px solid #e2e8f0' }}>
                      {['Reference', 'Buyer', 'HS Code', 'Mass (kg)', 'Status', 'XML', 'Date', ''].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, idx) => (
                      <tr key={s.id}
                        style={{ borderBottom: idx < filtered.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8faff'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}
                        onClick={() => router.push(`/dds/${s.id}`)}>
                        <td style={{ padding: '14px 16px' }}>
                          <p style={{ fontWeight: 700, color: '#0f172a', margin: 0, fontSize: 13, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{s.reference_number}</p>
                          {s.invoice_number && <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>{s.invoice_number}</p>}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <p style={{ fontWeight: 600, color: '#374151', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160 }}>{s.buyer_name}</p>
                          <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <IcoGlobe />{s.buyer_country}
                          </p>
                        </td>
                        <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#1a56db', background: '#eff6ff', padding: '2px 8px', borderRadius: 6 }}>{s.hs_code}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569', whiteSpace: 'nowrap' }}>
                          {s.net_mass_kg > 0 ? `${Number(s.net_mass_kg).toLocaleString('en-IN')} kg` : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                        <td style={{ padding: '14px 16px' }}><StatusBadge status={s.status} /></td>
                        <td style={{ padding: '14px 16px' }}>
                          {s.xml_content ? (
                            <button
                              onClick={e => { e.stopPropagation(); downloadXML(s.xml_content!, s.reference_number); }}
                              title="Download XML"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#f5f3ff', border: '1px solid #e9d5ff', borderRadius: 7, fontSize: 11, fontWeight: 700, color: '#7c3aed', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                              <IcoDown /> XML
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: '#cbd5e1' }}>—</span>
                          )}
                        </td>
                        <td style={{ padding: '14px 16px', fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                            <button
                              onClick={e => { e.stopPropagation(); softDelete(s.id); }}
                              disabled={deleting === s.id}
                              title="Delete DDS"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 7, color: deleting === s.id ? '#cbd5e1' : '#ef4444', cursor: deleting === s.id ? 'not-allowed' : 'pointer', flexShrink: 0, transition: 'all 0.15s' }}
                              onMouseEnter={e => { if (deleting !== s.id) { (e.currentTarget as HTMLButtonElement).style.background = '#fef2f2'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#fecaca'; } }}
                              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '#fff'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#e2e8f0'; }}>
                              <IcoTrash />
                            </button>
                            <div style={{ color: '#94a3b8' }}><IcoChev /></div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: '10px 20px', background: '#f8faff', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
                  {filtered.length} of {submissions.length} submission{submissions.length !== 1 ? 's' : ''}
                  {(search || statusFilter !== 'all') ? ' (filtered)' : ''}
                </p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                  Total mass: <strong>{submissions.reduce((a, s) => a + (Number(s.net_mass_kg) || 0), 0).toLocaleString('en-IN')} kg</strong>
                  {' · '}XML files: <strong>{xmlCount}</strong>
                </p>
              </div>
            </>
          )}
        </div>

        {/* ── TRACES NT CTA banner ─────────────────────────────────────────── */}
        {xmlCount > 0 && (
          <div id="nx-traces-banner" style={{ background: 'linear-gradient(135deg,#1e3a5f,#1a56db)', borderRadius: 16, padding: '20px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
                <IcoGlobe />
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#fff', margin: '0 0 4px' }}>
                  Ready to submit to EU TRACES NT?
                </p>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)', margin: 0, lineHeight: 1.5 }}>
                  You have {xmlCount} XML file{xmlCount !== 1 ? 's' : ''} ready for TRACES NT upload.
                  Log in to the EU TRACES NT portal and submit your Due Diligence Statements.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
              <div style={{ padding: '9px 18px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
                <IcoCheck /><span>TRACES NT Ready</span>
              </div>
              <a
                href="https://webgate.ec.europa.eu/tracesnt"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#fff', color: '#1a56db', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                Open TRACES NT (EU Login required) <IcoExtLink />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* ── Enterprise responsive CSS — 5 breakpoints ─────────────────────── */}
      <style>{`
        @keyframes nx-spin  { to { transform: rotate(360deg) } }
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-dds-pad { padding: 28px 40px !important; }
        }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-dds-pad   { padding: 16px 20px !important; }
          #nx-dds-stats { grid-template-columns: repeat(2,1fr) !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-dds-pad    { padding: 12px 14px !important; gap: 12px !important; }
          #nx-dds-stats  { grid-template-columns: 1fr 1fr !important; }
          #nx-dds-header { height: auto !important; flex-direction: column !important; align-items: flex-start !important; padding: 12px 0 !important; gap: 10px !important; }
          #nx-dds-new-label { display: inline !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-dds-stats  { gap: 8px !important; }
          #nx-dds-pad    { padding: 10px 12px !important; }
          #nx-traces-banner { flex-direction: column !important; align-items: flex-start !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-dds-stats  { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-dds-pad    { padding: 8px 10px !important; }
          #nx-dds-header { padding: 10px 0 !important; }
        }
      `}</style>
    </div>
  );
}
