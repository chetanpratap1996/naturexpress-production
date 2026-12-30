'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import {
  Plus,
  DownloadSimple,
  CaretRight,
  Trash,
  FileText,
  Code,
  GlobeHemisphereEast,
  Check,
  MagnifyingGlass,
  ArrowsClockwise,
  WarningCircle,
  X,
} from '@phosphor-icons/react';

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

type SortKey = 'newest' | 'oldest' | 'mass_desc';
const PAGE_SIZE = 20;

const IcoPlus    = () => <Plus size={15} weight="bold" />;
const IcoDown    = () => <DownloadSimple size={14} weight="duotone" />;
const IcoChev    = () => <CaretRight size={15} weight="bold" />;
const IcoTrash   = () => <Trash size={14} weight="duotone" />;
const IcoDoc     = () => <FileText size={20} weight="duotone" />;
const IcoXml     = () => <Code size={14} weight="duotone" />;
const IcoGlobe   = () => <GlobeHemisphereEast size={16} weight="duotone" />;
const IcoCheck   = () => <Check size={14} weight="bold" />;
const IcoSearch  = () => <MagnifyingGlass size={15} weight="duotone" />;
const IcoErr     = () => <WarningCircle size={15} weight="duotone" />;

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_CFG: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  Draft:     { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
  Pending:   { bg: '#fff7ed', text: '#c2410c', dot: '#f97316', border: '#fde68a' },
  Submitted: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', border: '#bbf7d0' },
  Approved:  { bg: '#eaf2ee', text: '#0f4c3a', dot: '#166534', border: '#cce0d6' },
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

function downloadDdsCsv(rows: DDSSubmission[]) {
  const headers = ['Reference', 'Invoice', 'Buyer', 'Country', 'HS Code', 'Net Mass (kg)', 'Status', 'Has XML', 'Created At'];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...rows.map(s => [
      esc(s.reference_number),
      esc(s.invoice_number),
      esc(s.buyer_name),
      esc(s.buyer_country),
      esc(s.hs_code),
      s.net_mass_kg ?? 0,
      esc(s.status),
      s.xml_content ? 'Yes' : 'No',
      esc(new Date(s.created_at).toISOString()),
    ].join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'naturexpress-dds-filings.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function DDSListPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [submissions, setSubmissions] = useState<DDSSubmission[]>([]);
  const [fetching, setFetching]       = useState(true);
  const [loadError, setLoadError]     = useState<string | null>(null);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy]           = useState<SortKey>('newest');
  const [page, setPage]               = useState(1);
  const [deleting, setDeleting]       = useState<string | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const userId = user?.id;

  const fetchDDS = useCallback(async (uid: string) => {
    const { data, error } = await supabase
      .from('dds_submissions')
      .select('id,reference_number,hs_code,net_mass_kg,invoice_number,buyer_name,buyer_country,xml_content,status,shipment_id,created_at,updated_at')
      .eq('user_id', uid)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (error) return { data: null as DDSSubmission[] | null, error: error.message };
    return { data: (data ?? []) as DDSSubmission[], error: null };
  }, []);

  const loadDDS = useCallback(async () => {
    if (!userId) return;
    setFetching(true);
    setLoadError(null);
    const res = await fetchDDS(userId);
    if (res.error) setLoadError(res.error);
    else setSubmissions(res.data ?? []);
    setFetching(false);
  }, [userId, fetchDDS]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchDDS(userId).then(res => {
      if (!active) return;
      if (res.error) setLoadError(res.error);
      else setSubmissions(res.data ?? []);
      setFetching(false);
    });
    return () => { active = false; };
  }, [userId, fetchDDS]);

  function downloadXML(xml: string, refNum: string) {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${refNum}.xml`; a.click();
    URL.revokeObjectURL(url);
  }

  async function softDelete(item: DDSSubmission) {
    if (!userId) return;
    setDeleting(item.id);
    const { error } = await supabase.from('dds_submissions')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', item.id).eq('user_id', userId);
    setDeleting(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    supabase.from('audit_log').insert({
      user_id: userId, action: 'DDS_DELETED', table_name: 'dds_submissions', record_id: item.id,
    }).then(() => {});
    setSubmissions(prev => prev.filter(s => s.id !== item.id));
    toast.success(`Deleted "${item.reference_number}"`, {
      action: {
        label: 'Undo',
        onClick: async () => {
          const { error: restoreErr } = await supabase.from('dds_submissions')
            .update({ deleted_at: null })
            .eq('id', item.id).eq('user_id', userId);
          if (restoreErr) { toast.error('Failed to restore DDS'); return; }
          setSubmissions(prev => [item, ...prev]);
          toast.success(`Restored "${item.reference_number}"`);
        },
      },
    });
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = submissions.filter(s => {
      const matchSearch = !q ||
        (s.reference_number ?? '').toLowerCase().includes(q) ||
        (s.buyer_name ?? '').toLowerCase().includes(q) ||
        (s.hs_code ?? '').toLowerCase().includes(q) ||
        (s.invoice_number ?? '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === 'mass_desc') return (Number(b.net_mass_kg) || 0) - (Number(a.net_mass_kg) || 0);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [submissions, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page]);

  const xmlCount = useMemo(() => submissions.filter(s => !!s.xml_content).length, [submissions]);
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { Draft: 0, Pending: 0, Submitted: 0, Approved: 0, Rejected: 0 };
    submissions.forEach(s => { if (s.status in counts) counts[s.status]++; });
    return counts;
  }, [submissions]);

  const stats = useMemo(() => ({
    total:    submissions.length,
    approved: submissions.filter(s => s.status === 'Submitted' || s.status === 'Approved').length,
    drafts:   submissions.filter(s => s.status === 'Draft' || s.status === 'Pending').length,
    xml:      xmlCount,
  }), [submissions, xmlCount]);

  const filteredTotals = useMemo(() => ({
    mass: filtered.reduce((a, s) => a + (Number(s.net_mass_kg) || 0), 0),
    xml: filtered.filter(s => !!s.xml_content).length,
  }), [filtered]);

  if (loading) return (
    <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f7f4' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#0f4c3a', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }}/>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div id="nx-dds-hdr-wrap" style={{ background: '#fff', borderBottom: '1px solid #e5e4de', padding: '0 32px' }}>
        <div id="nx-dds-header" style={{ maxWidth: 1280, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <IcoDoc />
            </div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>EU Export Filings (DDS)</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Customs-ready files and EU buyer verification passports</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={loadDDS} disabled={fetching} title="Refresh filings"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', border: '1px solid #e5e4de', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#5c635e', background: '#fafaf8', cursor: fetching ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
              <ArrowsClockwise size={14} weight="bold" style={fetching ? { animation: 'nx-spin 0.8s linear infinite' } : undefined} />
            </button>
            {filtered.length > 0 && (
              <button onClick={() => downloadDdsCsv(filtered)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: '1px solid #e5e4de', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                <IcoDown /><span id="nx-dds-new-label"> Export CSV</span>
              </button>
            )}
            <button onClick={() => router.push('/dds/new')}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(15,76,58,0.25)', transition: 'all 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 16px rgba(15,76,58,0.35)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 2px 10px rgba(15,76,58,0.25)'; }}>
              <IcoPlus /><span id="nx-dds-new-label"> New DDS</span>
            </button>
          </div>
        </div>
      </div>

      <div id="nx-dds-pad" style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Stats strip ──────────────────────────────────────────────────── */}
        <div id="nx-dds-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {[
            { label: 'Total DDS',          val: stats.total,    color: '#0f4c3a', bg: '#eaf2ee', icon: <IcoDoc /> },
            { label: 'Submitted/Approved',  val: stats.approved, color: '#16a34a', bg: '#f0fdf4', icon: <IcoCheck /> },
            { label: 'Draft/Pending',       val: stats.drafts,   color: '#d97706', bg: '#fff7ed', icon: <IcoDoc /> },
            { label: 'XML Generated',       val: stats.xml,      color: '#7c3aed', bg: '#f5f3ff', icon: <IcoXml /> },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, flexShrink: 0 }}>{s.icon}</div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: 0, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{s.val}</p>
                <p style={{ fontSize: 11, color: '#64748b', margin: '3px 0 0', fontWeight: 500 }}>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {loadError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#b91c1c' }}>
            <IcoErr /><span>Failed to load DDS filings: {loadError}</span>
            <button onClick={loadDDS} style={{ marginLeft: 'auto', fontSize: 12, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 700 }}>Retry →</button>
          </div>
        )}

        {/* ── Search + Filter + Sort ───────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
            <input type="text" placeholder="Search by reference, buyer, HS code…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{ width: '100%', padding: '10px 36px 10px 40px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }}/>
            {search && (
              <button type="button" onClick={() => { setSearch(''); setPage(1); }} aria-label="Clear search"
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', padding: 2 }}>
                <X size={14} weight="bold" />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 11, padding: 3, gap: 2, flexShrink: 0, overflowX: 'auto' }}>
            {['all', 'Draft', 'Pending', 'Submitted', 'Approved', 'Rejected'].map(s => {
              const cnt = s === 'all' ? submissions.length : (statusCounts[s] ?? 0);
              return (
                <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
                  style={{ padding: '6px 11px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s', background: statusFilter === s ? '#0f4c3a' : 'transparent', color: statusFilter === s ? '#fff' : '#64748b', boxShadow: statusFilter === s ? '0 1px 6px rgba(15,76,58,0.25)' : 'none', whiteSpace: 'nowrap' }}>
                  {s === 'all' ? 'All' : s} <span style={{ opacity: 0.75, fontVariantNumeric: 'tabular-nums' }}>({cnt})</span>
                </button>
              );
            })}
          </div>
          <select value={sortBy} onChange={e => { setSortBy(e.target.value as SortKey); setPage(1); }}
            style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', fontFamily: 'inherit', cursor: 'pointer' }}>
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
            <option value="mass_desc">Sort: Highest mass (kg)</option>
          </select>
        </div>

        {/* ── Table ─────────────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, overflow: 'hidden' }}>
          {fetching ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 56, background: '#f7f7f4', borderRadius: 8, animation: 'nx-pulse 1.5s ease infinite' }}/>)}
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
              {search || statusFilter !== 'all' ? (
                <button onClick={() => { setSearch(''); setStatusFilter('all'); setPage(1); }}
                  style={{ padding: '9px 18px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                  Reset filters
                </button>
              ) : (
                <button onClick={() => router.push('/dds/new')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <IcoPlus /> Create First DDS
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="nx-desktop-only" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f7f7f4', borderBottom: '1px solid #e2e8f0' }}>
                      {['Reference', 'Buyer', 'HS Code', 'Mass (kg)', 'Status', 'XML', 'Date', ''].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((s, idx) => (
                      <tr key={s.id}
                        style={{ borderBottom: idx < paged.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f7f7f4'; }}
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
                          <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600, color: '#0f4c3a', background: '#eaf2ee', padding: '2px 8px', borderRadius: 6 }}>{s.hs_code}</span>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                          {s.net_mass_kg > 0 ? `${Number(s.net_mass_kg).toLocaleString('en-IN')} kg` : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                        <td style={{ padding: '14px 16px' }}><StatusBadge status={s.status} /></td>
                        <td style={{ padding: '14px 16px' }}>
                          {s.xml_content ? (
                            <button
                              onClick={e => { e.stopPropagation(); downloadXML(s.xml_content!, s.reference_number); }}
                              title="Download XML"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 7, fontSize: 11, fontWeight: 700, color: '#0f4c3a', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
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
                              onClick={e => { e.stopPropagation(); softDelete(s); }}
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

              {/* Mobile card list */}
              <div className="nx-mobile-only">
                {paged.map((s, idx) => (
                  <div
                    key={s.id}
                    onClick={() => router.push(`/dds/${s.id}`)}
                    style={{
                      padding: '14px 14px',
                      borderBottom: idx < paged.length - 1 ? '1px solid #f2f1ec' : 'none',
                      background: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: 700, color: '#141815', margin: 0, fontSize: 13, fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.reference_number}</p>
                        <p style={{ fontSize: 11.5, color: '#5c635e', margin: '2px 0 0' }}>{s.buyer_name} · {s.buyer_country}</p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 11.5, color: '#5c635e', marginBottom: 10 }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f4c3a', background: '#eaf2ee', padding: '1px 7px', borderRadius: 5 }}>{s.hs_code}</span>
                      <span className="tabular-nums">{s.net_mass_kg > 0 ? `${Number(s.net_mass_kg).toLocaleString('en-IN')} kg` : '—'}</span>
                      <span style={{ color: '#7a827c' }}>{new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                      {s.xml_content && (
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); downloadXML(s.xml_content!, s.reference_number); }}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 7, fontSize: 11.5, fontWeight: 700, color: '#0f4c3a', cursor: 'pointer', fontFamily: 'inherit' }}
                        >
                          <IcoDown /> Download XML
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); softDelete(s); }}
                        disabled={deleting === s.id}
                        aria-label={`Delete ${s.reference_number}`}
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 9px', background: '#fff', border: '1px solid #fecaca', borderRadius: 7, color: deleting === s.id ? '#cbd5e1' : '#b91c1c', cursor: deleting === s.id ? 'not-allowed' : 'pointer' }}
                      >
                        <IcoTrash />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '10px 20px', background: '#f7f7f4', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} submission{filtered.length !== 1 ? 's' : ''}
                  {(search || statusFilter !== 'all') ? ` (filtered from ${submissions.length})` : ''}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                    Total mass: <strong>{filteredTotals.mass.toLocaleString('en-IN')} kg</strong>
                    {' · '}XML files: <strong>{filteredTotals.xml}</strong>
                  </p>
                  {totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button type="button" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}
                        style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #e2e8f0', background: '#fff', fontSize: 11, fontWeight: 600, color: '#374151', cursor: page <= 1 ? 'not-allowed' : 'pointer', opacity: page <= 1 ? 0.5 : 1 }}>
                        Prev
                      </button>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', fontVariantNumeric: 'tabular-nums' }}>{page}/{totalPages}</span>
                      <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                        style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #e2e8f0', background: '#fff', fontSize: 11, fontWeight: 600, color: '#374151', cursor: page >= totalPages ? 'not-allowed' : 'pointer', opacity: page >= totalPages ? 0.5 : 1 }}>
                        Next
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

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
          #nx-dds-hdr-wrap { padding: 0 14px !important; }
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
