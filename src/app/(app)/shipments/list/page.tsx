'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import {
  Plus,
  MagnifyingGlass,
  UploadSimple,
  CaretRight,
  Package,
  Check,
  Clock,
  FileText,
  WarningCircle,
  UsersThree,
  Trash,
  DownloadSimple,
  ArrowsClockwise,
  X,
  DotsThreeVertical,
  ArrowSquareOut,
} from '@phosphor-icons/react';
import { getShipmentNextAction, type ActionTone } from '@/lib/shipmentActions';
import { toast } from 'sonner';

const ACTION_TONE_STYLES: Record<ActionTone, { bg: string; border: string; color: string }> = {
  danger:  { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
  warning: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
  primary: { bg: '#eaf2ee', border: '#cce0d6', color: '#0f4c3a' },
  success: { bg: '#f0fdf4', border: '#bbf7d0', color: '#15803d' },
  neutral: { bg: '#f8fafc', border: '#e2e8f0', color: '#334155' },
};

interface Shipment {
  id: string; shipment_name: string; product_type: string; destination_country: string;
  status: string; payment_status: string; farmer_count: number; total_land_area: number;
  compliance_score: number | null; risk_level: string | null; created_at: string; pdf_url: string | null;
}

type SortKey = 'newest' | 'oldest' | 'score_desc' | 'score_asc' | 'farmers_desc' | 'area_desc';

const PAGE_SIZE = 20;

const IcoPlus    = () => <Plus size={15} weight="bold" />;
const IcoSearch  = () => <MagnifyingGlass size={15} weight="duotone" />;
const IcoUp      = () => <UploadSimple size={15} weight="duotone" />;
const IcoChev    = () => <CaretRight size={15} weight="bold" />;
const IcoShip    = () => <Package size={20} weight="duotone" />;
const IcoOk      = () => <Check size={14} weight="bold" />;
const IcoClock   = () => <Clock size={16} weight="duotone" />;
const IcoFile    = () => <FileText size={15} weight="duotone" />;
const IcoErr     = () => <WarningCircle size={15} weight="duotone" />;
const IcoFarmer  = () => <UsersThree size={14} weight="duotone" />;

const STATUS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  draft:      { bg: '#f1f5f9', text: '#475569', dot: '#94a3b8', border: '#e2e8f0' },
  processing: { bg: '#eaf2ee', text: '#0f4c3a', dot: '#166534', border: '#cce0d6' },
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
      <span style={{ fontSize: 12, fontWeight: 700, color, background: bg, padding: '1px 6px', borderRadius: 6, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{score}%</span>
    </div>
  );
}

function downloadShipmentsCsv(rows: Shipment[], filename: string) {
  const headers = ['Shipment Name', 'Product Type', 'Destination', 'Farmers', 'Land Area (ha)', 'Compliance (%)', 'Status', 'Created At'];
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...rows.map(s => [
      escape(s.shipment_name),
      escape(s.product_type),
      escape(s.destination_country),
      s.farmer_count ?? 0,
      Number(s.total_land_area ?? 0).toFixed(2),
      s.compliance_score ?? '',
      escape(s.status),
      escape(new Date(s.created_at).toISOString()),
    ].join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ShipmentsListPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useApp();
  const [shipments, setShipments]       = useState<Shipment[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy]             = useState<SortKey>('newest');
  const [page, setPage]                 = useState(1);
  const [selectedIds, setSelectedIds]   = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId]     = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const onDocClick = () => setOpenMenuId(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenMenuId(null); };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenuId]);

  useEffect(() => { if (!authLoading && !user) router.push('/login'); }, [user, authLoading, router]);

  const userId = user?.id;

  const fetchShipments = useCallback(async (uid: string) => {
    const { data, error: e } = await supabase
      .from('shipments')
      .select('id,shipment_name,product_type,destination_country,status,payment_status,farmer_count,total_land_area,compliance_score,risk_level,created_at,pdf_url')
      .eq('user_id', uid)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (e) return { data: null, error: e.message };
    return { data: data ?? [], error: null };
  }, []);

  const loadShipments = useCallback(async () => {
    if (!userId) return;
    setLoading(true); setError(null);
    const res = await fetchShipments(userId);
    if (res.error) setError(res.error);
    else setShipments(res.data ?? []);
    setLoading(false);
  }, [userId, fetchShipments]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchShipments(userId).then(res => {
      if (!active) return;
      if (res.error) setError(res.error);
      else setShipments(res.data ?? []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [userId, fetchShipments]);

  async function handleDeleteShipment(shipment: Shipment) {
    if (!user?.id) return;
    const uid = user.id;
    const { error: delErr } = await supabase
      .from('shipments')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', shipment.id)
      .eq('user_id', uid);
    if (delErr) {
      toast.error(delErr.message);
      return;
    }
    setShipments(prev => prev.filter(s => s.id !== shipment.id));
    setSelectedIds(prev => { const next = new Set(prev); next.delete(shipment.id); return next; });
    toast.success(`Deleted "${shipment.shipment_name}"`, {
      action: {
        label: 'Undo',
        onClick: async () => {
          const { error: restoreErr } = await supabase
            .from('shipments')
            .update({ deleted_at: null })
            .eq('id', shipment.id)
            .eq('user_id', uid);
          if (restoreErr) {
            toast.error('Failed to restore shipment');
            return;
          }
          setShipments(prev => [shipment, ...prev]);
          toast.success(`Restored "${shipment.shipment_name}"`);
        },
      },
    });
  }

  async function handleBulkDelete() {
    if (!user?.id || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    const { error: delErr } = await supabase
      .from('shipments')
      .update({ deleted_at: new Date().toISOString() })
      .in('id', ids)
      .eq('user_id', user.id);
    if (delErr) {
      toast.error(delErr.message);
      return;
    }
    setShipments(prev => prev.filter(s => !selectedIds.has(s.id)));
    setSelectedIds(new Set());
    toast.success(`Deleted ${ids.length} shipment${ids.length > 1 ? 's' : ''}`);
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = shipments.filter(s => {
      const matchSearch = !q ||
        (s.shipment_name ?? '').toLowerCase().includes(q) ||
        (s.destination_country ?? '').toLowerCase().includes(q) ||
        (s.product_type ?? '').toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' ? (s.status === 'completed' || s.status === 'paid') : s.status === statusFilter);
      return matchSearch && matchStatus;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest': return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'score_desc': return (b.compliance_score ?? -1) - (a.compliance_score ?? -1);
        case 'score_asc': return (a.compliance_score ?? 999) - (b.compliance_score ?? 999);
        case 'farmers_desc': return (b.farmer_count ?? 0) - (a.farmer_count ?? 0);
        case 'area_desc': return (Number(b.total_land_area) || 0) - (Number(a.total_land_area) || 0);
        case 'newest':
        default: return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [shipments, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const paged = useMemo(
    () => filteredAndSorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredAndSorted, page]
  );

  const allOnPageSelected = paged.length > 0 && paged.every(s => selectedIds.has(s.id));

  function toggleSelectAllOnPage() {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paged.forEach(s => next.delete(s.id));
      } else {
        paged.forEach(s => next.add(s.id));
      }
      return next;
    });
  }

  function toggleRow(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const stats = useMemo(() => {
    const scored = shipments.filter(s => s.compliance_score !== null);
    return {
      total:      shipments.length,
      completed:  shipments.filter(s => s.status === 'completed' || s.status === 'paid').length,
      processing: shipments.filter(s => s.status === 'processing').length,
      draft:      shipments.filter(s => s.status === 'draft').length,
      avgScore:   scored.length ? Math.round(scored.reduce((a, s) => a + (s.compliance_score ?? 0), 0) / scored.length) : 0,
    };
  }, [shipments]);

  const filteredTotals = useMemo(() => ({
    land: filteredAndSorted.reduce((a, s) => a + (Number(s.total_land_area) || 0), 0),
    farmers: filteredAndSorted.reduce((a, s) => a + (s.farmer_count || 0), 0),
  }), [filteredAndSorted]);

  if (!user) return null;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Page header ──────────────────────────────────────────── */}
      <div id="nx-list-hdr-wrap" style={{ background: '#fff', borderBottom: '1px solid #e5e4de', padding: '0 32px' }}>
        <div id="nx-list-header" style={{ maxWidth: 1280, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <IcoShip />
            </div>
            <div>
              <h1 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>Shipments</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Export batches and EU readiness</p>
            </div>
          </div>
          <div id="nx-list-actions" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={loadShipments} disabled={loading} title="Refresh shipments"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', border: '1px solid #e5e4de', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#5c635e', background: '#fafaf8', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
              <ArrowsClockwise size={14} weight="bold" style={loading ? { animation: 'nx-spin 0.8s linear infinite' } : undefined} />
            </button>
            {filteredAndSorted.length > 0 && (
              <button onClick={() => downloadShipmentsCsv(filteredAndSorted, 'naturexpress-shipments.csv')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: '1px solid #e5e4de', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                <DownloadSimple size={14} weight="duotone" /><span className="nx-list-btn-label"> Export CSV</span>
              </button>
            )}
            <Link href="/shipments/import"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', transition: 'all 0.15s' }}>
              <IcoUp /><span className="nx-list-btn-label"> Bulk CSV Upload</span>
            </Link>
            <Link href="/shipments/new"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none', boxShadow: '0 2px 10px rgba(15,76,58,0.25)', transition: 'all 0.15s' }}>
              <IcoPlus /><span className="nx-list-btn-label"> New Shipment</span>
            </Link>
          </div>
        </div>
      </div>

      <div id="nx-list-pad" style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>

        {/* ── Stats strip ──────────────────────────────────────────── */}
        <div id="nx-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
          {[
            { label: 'Total Shipments', val: stats.total,      color: '#0f4c3a', bg: '#eaf2ee', icon: <IcoShip /> },
            { label: 'Completed',       val: stats.completed,  color: '#16a34a', bg: '#f0fdf4', icon: <IcoOk /> },
            { label: 'Processing',      val: stats.processing, color: '#0ea5e9', bg: '#ecfeff', icon: <IcoClock /> },
            { label: 'Draft',           val: stats.draft,      color: '#64748b', bg: '#f1f5f9', icon: <IcoFile /> },
            { label: 'Avg Compliance',  val: `${stats.avgScore}%`, color: stats.avgScore >= 80 ? '#16a34a' : '#d97706', bg: stats.avgScore >= 80 ? '#f0fdf4' : '#fff7ed', icon: <IcoOk /> },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 14, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, flexShrink: 0 }}>{s.icon}</div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 20, fontWeight: 800, color: s.color, margin: 0, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{s.val}</p>
                <p style={{ fontSize: 11, color: '#64748b', margin: '3px 0 0', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Search + Filter + Sort ───────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><IcoSearch /></div>
            <input type="text" placeholder="Search by name, product, or destination…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{ width: '100%', padding: '10px 36px 10px 40px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
              onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear search"
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', color: '#94a3b8', cursor: 'pointer', display: 'flex', padding: 2 }}>
                <X size={14} weight="bold" />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 11, padding: 3, gap: 2, flexShrink: 0, overflowX: 'auto' }}>
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'draft', label: 'Draft', count: stats.draft },
              { key: 'processing', label: 'Processing', count: stats.processing },
              { key: 'completed', label: 'Completed', count: stats.completed },
            ].map(s => (
              <button key={s.key} onClick={() => { setStatusFilter(s.key); setPage(1); }}
                style={{ padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit', transition: 'all 0.15s', background: statusFilter === s.key ? '#0f4c3a' : 'transparent', color: statusFilter === s.key ? '#fff' : '#64748b', boxShadow: statusFilter === s.key ? '0 1px 6px rgba(15,76,58,0.25)' : 'none', whiteSpace: 'nowrap' }}>
                {s.label} <span style={{ opacity: 0.75, fontVariantNumeric: 'tabular-nums' }}>({s.count})</span>
              </button>
            ))}
          </div>
          <select value={sortBy} onChange={e => { setSortBy(e.target.value as SortKey); setPage(1); }}
            style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 11, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', fontFamily: 'inherit', cursor: 'pointer' }}>
            <option value="newest">Sort: Newest first</option>
            <option value="oldest">Sort: Oldest first</option>
            <option value="score_desc">Sort: Highest compliance</option>
            <option value="score_asc">Sort: Lowest compliance</option>
            <option value="farmers_desc">Sort: Most farmers</option>
            <option value="area_desc">Sort: Largest area (ha)</option>
          </select>
        </div>

        {/* ── Bulk Action Bar ──────────────────────────────────────── */}
        {selectedIds.size > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#eaf2ee', border: '1px solid #cce0d6', borderRadius: 12, padding: '10px 16px', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#0f4c3a' }}>
              {selectedIds.size} shipment{selectedIds.size > 1 ? 's' : ''} selected
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" onClick={() => downloadShipmentsCsv(shipments.filter(s => selectedIds.has(s.id)), 'selected-shipments.csv')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: '1px solid #cce0d6', background: '#fff', color: '#0f4c3a', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                <DownloadSimple size={13} weight="duotone" /> Export Selected
              </button>
              <button type="button" onClick={handleBulkDelete}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                <Trash size={13} weight="duotone" /> Delete Selected
              </button>
              <button type="button" onClick={() => setSelectedIds(new Set())}
                style={{ padding: '6px 10px', borderRadius: 8, border: 'none', background: 'transparent', color: '#475569', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                Clear
              </button>
            </div>
          </div>
        )}

        {/* ── Error ────────────────────────────────────────────────── */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#b91c1c' }}>
            <IcoErr /><span>{error}</span>
            <button onClick={loadShipments} style={{ marginLeft: 'auto', fontSize: 12, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Retry →</button>
          </div>
        )}

        {/* ── Table ────────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e5e4de', borderRadius: 16, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 56, background: '#f7f7f4', borderRadius: 8, animation: 'nx-pulse 1.5s ease infinite' }} />)}
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ width: 60, height: 60, borderRadius: 18, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: '#94a3b8' }}><IcoShip /></div>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>{search || statusFilter !== 'all' ? 'No matching shipments' : 'No shipments yet'}</p>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 22px', lineHeight: 1.6 }}>{search ? `No results for "${search}". Try a different search.` : 'Create your first shipment to begin EUDR compliance verification.'}</p>
              {search || statusFilter !== 'all' ? (
                <button onClick={() => { setSearch(''); setStatusFilter('all'); }} style={{ padding: '9px 18px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                  Reset filters
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link href="/shipments/import" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' }}>
                    <IcoUp /> Bulk CSV Upload
                  </Link>
                  <Link href="/shipments/new" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' }}>
                    <IcoPlus /> Create First Shipment
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="nx-desktop-only" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f7f7f4', borderBottom: '1px solid #e2e8f0' }}>
                      <th style={{ padding: '10px 12px', width: 36 }}>
                        <input type="checkbox" checked={allOnPageSelected} onChange={toggleSelectAllOnPage} aria-label="Select all on page" style={{ cursor: 'pointer' }} />
                      </th>
                      {['Shipment', 'Destination', 'Farmers', 'Land Area', 'Compliance', 'Status', 'Date', 'Actions'].map(h => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: h === 'Actions' ? 'right' : 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((s, idx) => (
                      <tr key={s.id} onClick={() => router.push(`/shipments/${s.id}`)}
                        style={{ borderBottom: idx < paged.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.1s', background: selectedIds.has(s.id) ? '#f4f7f5' : '' }}
                        onMouseEnter={e => { if (!selectedIds.has(s.id)) (e.currentTarget as HTMLTableRowElement).style.background = '#f7f7f4'; }}
                        onMouseLeave={e => { if (!selectedIds.has(s.id)) (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                        <td style={{ padding: '12px 12px' }} onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedIds.has(s.id)} onChange={() => toggleRow(s.id)} aria-label={`Select ${s.shipment_name}`} style={{ cursor: 'pointer' }} />
                        </td>
                        <td style={{ padding: '12px 12px' }}>
                          <p style={{ fontWeight: 700, color: '#0f172a', margin: 0, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 160 }}>{s.shipment_name}</p>
                          <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0' }}>{s.product_type}</p>
                        </td>
                        <td style={{ padding: '12px 12px', color: '#475569', fontWeight: 500, whiteSpace: 'nowrap' }}>{s.destination_country}</td>
                        <td style={{ padding: '12px 10px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
                            <div style={{ color: '#94a3b8' }}><IcoFarmer /></div>
                            <span style={{ fontWeight: 700, color: '#374151' }}>{s.farmer_count}</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 10px', color: '#475569', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                          {s.total_land_area > 0 ? `${Number(s.total_land_area).toFixed(1)} ha` : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                        <td style={{ padding: '12px 10px', minWidth: 105 }}><ComplianceBar score={s.compliance_score} /></td>
                        <td style={{ padding: '12px 10px' }}><StatusBadge status={s.status} /></td>
                        <td style={{ padding: '12px 10px', fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '12px 12px' }}>
                          {(() => {
                            const action = getShipmentNextAction(s);
                            const ts = ACTION_TONE_STYLES[action.tone];
                            const isMenuOpen = openMenuId === `d-${s.id}`;
                            return (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', position: 'relative' }}>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); router.push(action.href); }}
                                  title={`${action.reason} Next: ${action.nextOutcome}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5,
                                    padding: '5px 10px',
                                    background: ts.bg,
                                    border: `1px solid ${ts.border}`,
                                    borderRadius: 7,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: ts.color,
                                    cursor: 'pointer',
                                    fontFamily: 'inherit',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  <IcoFile /> {action.label}
                                </button>
                                <div style={{ position: 'relative' }}>
                                  <button
                                    type="button"
                                    aria-label={`More actions for ${s.shipment_name}`}
                                    aria-expanded={isMenuOpen}
                                    onClick={(e) => { e.stopPropagation(); setOpenMenuId(isMenuOpen ? null : `d-${s.id}`); }}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      width: 28,
                                      height: 28,
                                      background: isMenuOpen ? '#f4f3ee' : '#fff',
                                      border: '1px solid #e5e4de',
                                      borderRadius: 7,
                                      color: '#475569',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <DotsThreeVertical size={15} weight="bold" />
                                  </button>
                                  {isMenuOpen && (
                                    <div
                                      role="menu"
                                      onClick={(e) => e.stopPropagation()}
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: 'calc(100% + 4px)',
                                        minWidth: 175,
                                        background: '#fff',
                                        border: '1px solid #e5e4de',
                                        borderRadius: 9,
                                        boxShadow: '0 10px 28px rgba(20,24,21,0.14)',
                                        padding: 5,
                                        zIndex: 40,
                                      }}
                                    >
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => { setOpenMenuId(null); router.push(`/shipments/${s.id}`); }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12, fontWeight: 500, color: '#26302a', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                      >
                                        <ArrowSquareOut size={14} weight="duotone" /> Open Batch
                                      </button>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => { setOpenMenuId(null); router.push(`/shipments/import?shipment=${s.id}`); }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12, fontWeight: 500, color: '#26302a', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                      >
                                        <IcoUp /> Add Farms
                                      </button>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => { setOpenMenuId(null); router.push(`/shipments/new?clone_from=${s.id}`); }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12, fontWeight: 500, color: '#26302a', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                      >
                                        <IcoPlus /> Repeat Settings
                                      </button>
                                      <div style={{ height: 1, background: '#ecebe6', margin: '4px 4px' }} />
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          if (window.confirm(`Delete shipment "${s.shipment_name}"?`)) {
                                            handleDeleteShipment(s);
                                          }
                                        }}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12, fontWeight: 600, color: '#b91c1c', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                      >
                                        <Trash size={14} weight="duotone" /> Delete Shipment
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <div style={{ color: '#94a3b8' }}><IcoChev /></div>
                              </div>
                            );
                          })()}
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
                    onClick={() => router.push(`/shipments/${s.id}`)}
                    style={{
                      padding: '14px 14px',
                      borderBottom: idx < paged.length - 1 ? '1px solid #f2f1ec' : 'none',
                      background: selectedIds.has(s.id) ? '#f4f7f5' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
                      <div onClick={e => e.stopPropagation()} style={{ paddingTop: 2 }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(s.id)}
                          onChange={() => toggleRow(s.id)}
                          aria-label={`Select ${s.shipment_name}`}
                          style={{ width: 17, height: 17, cursor: 'pointer', accentColor: '#0f4c3a' }}
                        />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                          <p style={{ fontWeight: 700, color: '#141815', margin: 0, fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.shipment_name}</p>
                          <StatusBadge status={s.status} />
                        </div>
                        <p style={{ fontSize: 11.5, color: '#5c635e', margin: '3px 0 0' }}>
                          {s.product_type} · {s.destination_country}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingLeft: 27, marginBottom: 10 }}>
                      <span className="tabular-nums" style={{ fontSize: 12, color: '#5c635e' }}>
                        <strong style={{ color: '#141815' }}>{s.farmer_count}</strong> farms · {s.total_land_area > 0 ? `${Number(s.total_land_area).toFixed(1)} ha` : '—'}
                      </span>
                      <div style={{ width: 110 }}>
                        <ComplianceBar score={s.compliance_score} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingLeft: 27 }}>
                      <span style={{ fontSize: 11, color: '#7a827c' }}>
                        {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
                        {(() => {
                          const action = getShipmentNextAction(s);
                          const ts = ACTION_TONE_STYLES[action.tone];
                          const isMenuOpen = openMenuId === `m-${s.id}`;
                          return (
                            <>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); router.push(action.href); }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '6px 11px',
                                  background: ts.bg,
                                  border: `1px solid ${ts.border}`,
                                  borderRadius: 7,
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  color: ts.color,
                                  cursor: 'pointer',
                                  fontFamily: 'inherit',
                                }}
                              >
                                <IcoFile /> {action.label}
                              </button>
                              <button
                                type="button"
                                aria-label={`More actions for ${s.shipment_name}`}
                                onClick={(e) => { e.stopPropagation(); setOpenMenuId(isMenuOpen ? null : `m-${s.id}`); }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  width: 30,
                                  height: 30,
                                  background: isMenuOpen ? '#f4f3ee' : '#fff',
                                  border: '1px solid #e5e4de',
                                  borderRadius: 7,
                                  color: '#475569',
                                  cursor: 'pointer',
                                }}
                              >
                                <DotsThreeVertical size={15} weight="bold" />
                              </button>
                              {isMenuOpen && (
                                <div
                                  role="menu"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    bottom: 'calc(100% + 4px)',
                                    minWidth: 165,
                                    background: '#fff',
                                    border: '1px solid #e5e4de',
                                    borderRadius: 9,
                                    boxShadow: '0 10px 28px rgba(20,24,21,0.16)',
                                    padding: 5,
                                    zIndex: 40,
                                  }}
                                >
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => { setOpenMenuId(null); router.push(`/shipments/import?shipment=${s.id}`); }}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12.5, fontWeight: 500, color: '#26302a', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                  >
                                    <IcoUp /> Add Farms
                                  </button>
                                  <div style={{ height: 1, background: '#ecebe6', margin: '4px 4px' }} />
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      if (window.confirm(`Delete shipment "${s.shipment_name}"?`)) {
                                        handleDeleteShipment(s);
                                      }
                                    }}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, border: 'none', background: 'transparent', fontSize: 12.5, fontWeight: 600, color: '#b91c1c', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                                  >
                                    <Trash size={14} weight="duotone" /> Delete
                                  </button>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '10px 20px', background: '#f7f7f4', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredAndSorted.length)} of {filteredAndSorted.length} shipment{filteredAndSorted.length !== 1 ? 's' : ''}
                  {(search || statusFilter !== 'all') ? ` (filtered from ${shipments.length})` : ''}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                    Land: <strong>{filteredTotals.land.toFixed(1)} ha</strong> · Farmers: <strong>{filteredTotals.farmers}</strong>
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

      {/* ══ ENTERPRISE RESPONSIVE CSS — 5 breakpoints ═══════════ */}
      <style>{`
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes nx-spin  { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-list-pad { padding: 28px 40px !important; }
        }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-list-pad  { padding: 16px 20px !important; }
          #nx-stats-grid { grid-template-columns: repeat(3,1fr) !important; }
          #nx-list-hdr-wrap { padding: 0 20px !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-list-pad   { padding: 12px 14px !important; gap: 12px !important; }
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-stats-grid > div { padding: 11px 12px !important; gap: 9px !important; }
          #nx-list-header { height: auto !important; flex-direction: column !important; align-items: flex-start !important; padding: 12px 0 !important; gap: 10px !important; }
          #nx-list-actions { width: 100% !important; flex-wrap: wrap !important; gap: 6px !important; }
          #nx-list-actions > button,
          #nx-list-actions > a { flex: 1 1 auto !important; justify-content: center !important; padding: 8px 10px !important; font-size: 12px !important; }
          #nx-list-hdr-wrap { padding: 0 14px !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-list-pad { padding: 10px 12px !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-stats-grid { grid-template-columns: 1fr 1fr !important; gap: 7px !important; }
          #nx-stats-grid > div { padding: 10px 10px !important; }
          #nx-list-pad { padding: 8px 10px !important; }
        }
      `}</style>
    </div>
  );
}
