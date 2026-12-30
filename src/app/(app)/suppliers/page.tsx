'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import WhatsAppPresetButton from '@/components/WhatsAppPresetButton';
import { toast } from 'sonner';
import PartnersTabBar from '@/components/PartnersTabBar';
import {
  Plus,
  MagnifyingGlass,
  UsersThree,
  GlobeHemisphereEast,
  EnvelopeSimple,
  Phone,
  Trash,
  X,
  WarningCircle,
  ArrowsClockwise,
  DownloadSimple,
} from '@phosphor-icons/react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Supplier {
  id: string;
  name: string;
  country: string;
  product_type: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  risk_tag: string | null;
  notes: string | null;
  created_at: string;
  deleted_at: string | null;
}

interface NewSupplierForm {
  name: string;
  country: string;
  product_type: string;
  contact_person: string;
  email: string;
  phone: string;
  risk_tag: string;
  notes: string;
}

const EMPTY_FORM: NewSupplierForm = {
  name: '', country: '', product_type: 'Coffee', contact_person: '',
  email: '', phone: '', risk_tag: 'low', notes: '',
};

const Ico = {
  Plus:    () => <Plus size={14} weight="bold" />,
  Search:  () => <MagnifyingGlass size={15} weight="duotone" />,
  Supplier:() => <UsersThree size={20} weight="duotone" />,
  Globe:   () => <GlobeHemisphereEast size={13} weight="duotone" />,
  Mail:    () => <EnvelopeSimple size={13} weight="duotone" />,
  Phone:   () => <Phone size={13} weight="duotone" />,
  Trash:   () => <Trash size={13} weight="duotone" />,
  Close:   () => <X size={18} weight="bold" />,
  Spin:    () => <div style={{ width:14, height:14, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'nx-spin .7s linear infinite' }}/>,
  Err:     () => <WarningCircle size={16} weight="duotone" />,
};

// ─── Risk badge ───────────────────────────────────────────────────────────────
const RISK: Record<string, { bg: string; text: string; label: string }> = {
  low:      { bg: '#f0fdf4', text: '#15803d', label: 'Low Risk'    },
  medium:   { bg: '#fff7ed', text: '#c2410c', label: 'Medium Risk' },
  high:     { bg: '#fef2f2', text: '#b91c1c', label: 'High Risk'   },
  unverified:{ bg: '#f1f5f9', text: '#64748b', label: 'Unverified' },
};
function RiskBadge({ tag }: { tag: string | null }) {
  const cfg = RISK[tag ?? 'unverified'] ?? RISK.unverified;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 100, background: cfg.bg, fontSize: 11, fontWeight: 700, color: cfg.text, whiteSpace: 'nowrap' }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.text, flexShrink: 0 }} />{cfg.label}
    </span>
  );
}

// ─── Form field helper ────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9,
  fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none',
  fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
};

// ─── Main page ────────────────────────────────────────────────────────────────
export default function SuppliersPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [suppliers, setSuppliers]     = useState<Supplier[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [search, setSearch]           = useState('');
  const [riskFilter, setRiskFilter]   = useState('all');

  // Modal state
  const [open, setOpen]   = useState(false);
  const [form, setForm]   = useState<NewSupplierForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const userId = user?.id;

  const fetchSuppliers = useCallback(async (uid: string) => {
    const { data, error: e } = await supabase
      .from('suppliers')
      .select('id,name,country,product_type,contact_person,email,phone,risk_tag,notes,created_at,deleted_at')
      .eq('user_id', uid)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (e) return { data: null as Supplier[] | null, error: e.message };
    return { data: (data ?? []) as Supplier[], error: null };
  }, []);

  const load = useCallback(async () => {
    if (!userId) return;
    setPageLoading(true); setError(null);
    const res = await fetchSuppliers(userId);
    if (res.error) setError(res.error);
    else setSuppliers(res.data ?? []);
    setPageLoading(false);
  }, [userId, fetchSuppliers]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchSuppliers(userId).then(res => {
      if (!active) return;
      if (res.error) setError(res.error);
      else setSuppliers(res.data ?? []);
      setPageLoading(false);
    });
    return () => { active = false; };
  }, [userId, fetchSuppliers]);

  const filtered = useMemo(() => suppliers.filter(s => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q ||
      (s.name ?? '').toLowerCase().includes(q) ||
      (s.country ?? '').toLowerCase().includes(q) ||
      (s.product_type ?? '').toLowerCase().includes(q) ||
      (s.contact_person ?? '').toLowerCase().includes(q);
    const matchRisk = riskFilter === 'all' || s.risk_tag === riskFilter;
    return matchSearch && matchRisk;
  }), [suppliers, search, riskFilter]);

  const stats = useMemo(() => ({
    total:      suppliers.length,
    low:        suppliers.filter(s => s.risk_tag === 'low').length,
    medium:     suppliers.filter(s => s.risk_tag === 'medium').length,
    high:       suppliers.filter(s => s.risk_tag === 'high').length,
    unverified: suppliers.filter(s => !s.risk_tag || s.risk_tag === 'unverified').length,
    countries:  new Set(suppliers.map(s => s.country).filter(Boolean)).size,
  }), [suppliers]);

  function exportCsv() {
    const headers = ['Name', 'Country', 'Product', 'Contact', 'Email', 'Phone', 'Risk', 'Notes'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.join(','),
      ...filtered.map(s => [esc(s.name), esc(s.country), esc(s.product_type), esc(s.contact_person), esc(s.email), esc(s.phone), esc(s.risk_tag || 'unverified'), esc(s.notes)].join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naturexpress-suppliers.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSave() {
    if (!user?.id) return;
    const uid = user.id;
    if (!form.name.trim()) { setFormErr('Supplier name is required.'); return; }
    if (!form.country.trim()) { setFormErr('Country is required.'); return; }
    setSaving(true); setFormErr(null);
    const { error: e } = await supabase.from('suppliers').insert({
      user_id:        uid,
      name:           form.name.trim(),
      country:        form.country.trim(),
      product_type:   form.product_type,
      contact_person: form.contact_person.trim() || null,
      email:          form.email.trim() || null,
      phone:          form.phone.trim() || null,
      risk_tag:       form.risk_tag || 'low',
      notes:          form.notes.trim() || null,
      deleted_at:     null,
    });
    if (e) { setFormErr(e.message); setSaving(false); return; }
    await supabase.from('audit_log').insert({
      user_id: uid,
      action: 'supplier_created',
      table_name: 'suppliers',
      new_values: { name: form.name.trim() },
    });
    setForm(EMPTY_FORM);
    setOpen(false);
    setSaving(false);
    load();
  }

  async function softDelete(id: string, name: string) {
    if (!userId) return;
    const removed = suppliers.find(s => s.id === id);
    const { error: delErr } = await supabase.from('suppliers').update({ deleted_at: new Date().toISOString() }).eq('id', id).eq('user_id', userId);
    if (delErr) { toast.error(delErr.message); return; }
    await supabase.from('audit_log').insert({
      user_id: userId,
      action: 'supplier_deleted',
      table_name: 'suppliers',
      record_id: id,
      new_values: { id, name },
    });
    setSuppliers(prev => prev.filter(s => s.id !== id));
    toast.success(`Removed "${name}"`, {
      action: removed ? {
        label: 'Undo',
        onClick: async () => {
          const { error: resErr } = await supabase.from('suppliers').update({ deleted_at: null }).eq('id', id).eq('user_id', userId);
          if (resErr) { toast.error('Failed to restore supplier'); return; }
          setSuppliers(prev => [removed, ...prev]);
          toast.success(`Restored "${name}"`);
        },
      } : undefined,
    });
  }

  function openModal() { setForm(EMPTY_FORM); setFormErr(null); setOpen(true); }
  function closeModal() { if (!saving) { setOpen(false); setFormErr(null); } }
  function set(k: keyof NewSupplierForm, v: string) { setForm(prev => ({ ...prev, [k]: v })); }

  if (!user) return null;

  return (
    <div id="nx-suppliers-page" style={{ minHeight: '100dvh', background: '#f7f7f4', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div id="nx-suppliers-header" style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 24px' }}>
        <div id="nx-sup-header" style={{ maxWidth: 1280, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: '#0f4c3a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <Ico.Supplier />
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>Suppliers</h1>
              <p id="nx-sup-subtitle" style={{ fontSize: 11, color: '#64748b', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Manage your supply chain partners</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button onClick={load} disabled={pageLoading} title="Refresh suppliers"
              style={{ display: 'flex', alignItems: 'center', padding: '8px 10px', border: '1px solid #e5e4de', borderRadius: 10, background: '#fafaf8', color: '#5c635e', cursor: pageLoading ? 'not-allowed' : 'pointer' }}>
              <ArrowsClockwise size={14} weight="bold" style={pageLoading ? { animation: 'nx-spin 0.8s linear infinite' } : undefined} />
            </button>
            {filtered.length > 0 && (
              <button onClick={exportCsv}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', border: '1px solid #e5e4de', borderRadius: 10, fontSize: 12, fontWeight: 600, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                <DownloadSimple size={14} weight="duotone" /> <span className="nx-sup-btn-label">Export CSV</span>
              </button>
            )}
            <WhatsAppPresetButton
              showPresetMenu
              label="WhatsApp 1-Tap"
              phone={suppliers[0]?.phone}
              context={{
                recipientName: suppliers[0]?.name,
                companyName: user?.companyName,
              }}
            />
            <button onClick={openModal}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(15,76,58,0.25)', whiteSpace: 'nowrap', flexShrink: 0 }}>
              <Ico.Plus /> <span>New Supplier</span>
            </button>
          </div>
        </div>
      </div>

      <div id="nx-sup-pad" style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <PartnersTabBar />

        {/* ── Stats strip ─────────────────────────────────────────── */}
        <div id="nx-suppliers-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12 }}>
          {[
            { label: 'Total Suppliers', val: stats.total,     color: '#0f4c3a', bg: '#eaf2ee' },
            { label: 'Low Risk',        val: stats.low,       color: '#16a34a', bg: '#f0fdf4' },
            { label: 'Medium Risk',     val: stats.medium,    color: '#d97706', bg: '#fff7ed' },
            { label: 'High Risk',       val: stats.high,      color: '#dc2626', bg: '#fef2f2' },
            { label: 'Countries',       val: stats.countries, color: '#0f4c3a', bg: '#eaf2ee' },
          ].map(s => (
            <div key={s.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '14px 18px' }}>
              <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: 0, lineHeight: 1 }}>{pageLoading ? '…' : s.val}</p>
              <p style={{ fontSize: 11, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* ── Search + filter ──────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div id="nx-suppliers-search" style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }}><Ico.Search /></div>
            <input type="text" placeholder="Search by name, country, product, or contact…" value={search} onChange={e => setSearch(e.target.value)}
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
              { key: 'all', count: stats.total },
              { key: 'low', count: stats.low },
              { key: 'medium', count: stats.medium },
              { key: 'high', count: stats.high },
              { key: 'unverified', count: stats.unverified },
            ].map(r => (
              <button key={r.key} onClick={() => setRiskFilter(r.key)}
                style={{ padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, textTransform: 'capitalize', fontFamily: 'inherit', transition: 'all 0.15s', background: riskFilter === r.key ? '#0f4c3a' : 'transparent', color: riskFilter === r.key ? '#fff' : '#64748b', boxShadow: riskFilter === r.key ? '0 1px 6px rgba(15,76,58,0.25)' : 'none', whiteSpace: 'nowrap' }}>
                {r.key} <span style={{ opacity: 0.75, fontVariantNumeric: 'tabular-nums' }}>({r.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Error ───────────────────────────────────────────────── */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#b91c1c' }}>
            <Ico.Err /><span>{error}</span>
            <button onClick={load} style={{ marginLeft: 'auto', fontSize: 12, color: '#0f4c3a', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>Retry →</button>
          </div>
        )}

        {/* ── Table ───────────────────────────────────────────────── */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
          {pageLoading ? (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1,2,3,4].map(i => <div key={i} style={{ height: 56, background: '#f7f7f4', borderRadius: 8, animation: 'nx-pulse 1.5s ease infinite' }} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ width: 60, height: 60, borderRadius: 18, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', color: '#94a3b8' }}><Ico.Supplier /></div>
              <p style={{ fontSize: 16, fontWeight: 700, color: '#374151', margin: '0 0 8px' }}>{search || riskFilter !== 'all' ? 'No matching suppliers' : 'No suppliers yet'}</p>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 22px', lineHeight: 1.6 }}>{search ? `No results for "${search}".` : 'Add your first supplier to track your supply chain.'}</p>
              {!search && riskFilter === 'all' && (
                <button onClick={openModal} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 20px', background: '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <Ico.Plus /> Add First Supplier
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div id="nx-sup-desk-table" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f7f7f4', borderBottom: '1px solid #e2e8f0' }}>
                      {['Supplier', 'Country', 'Product', 'Contact', 'Email / Phone', 'Risk', 'Added', ''].map(h => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((s, idx) => (
                      <tr key={s.id}
                        style={{ borderBottom: idx < filtered.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f7f7f4'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                        <td style={{ padding: '14px 16px' }}>
                          <p style={{ fontWeight: 700, color: '#0f172a', margin: 0, fontSize: 13 }}>{s.name}</p>
                          {s.notes && <p style={{ fontSize: 11, color: '#94a3b8', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{s.notes}</p>}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#475569' }}>
                            <Ico.Globe /><span style={{ fontWeight: 500 }}>{s.country}</span>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569', fontWeight: 500 }}>{s.product_type}</td>
                        <td style={{ padding: '14px 16px', color: '#374151' }}>{s.contact_person ?? <span style={{ color: '#94a3b8' }}>—</span>}</td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            {s.email && <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#475569', fontSize: 12 }}><Ico.Mail />{s.email}</div>}
                            {s.phone && <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#475569', fontSize: 12 }}><Ico.Phone />{s.phone}</div>}
                            {!s.email && !s.phone && <span style={{ color: '#94a3b8' }}>—</span>}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}><RiskBadge tag={s.risk_tag} /></td>
                        <td style={{ padding: '14px 16px', color: '#94a3b8', fontSize: 12, whiteSpace: 'nowrap' }}>
                          {new Date(s.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <WhatsAppPresetButton
                              compact
                              preset="farmer_gps"
                              label="WhatsApp GPS"
                              phone={s.phone}
                              context={{
                                recipientName: s.name,
                                companyName: user?.companyName,
                              }}
                            />
                            <button onClick={() => softDelete(s.id, s.name)}
                              title="Remove supplier"
                              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', cursor: 'pointer' }}>
                              <Ico.Trash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div id="nx-sup-mob-cards" style={{ display: 'none', flexDirection: 'column' }}>
                {filtered.map((s, idx) => (
                  <div key={s.id} style={{ padding: '14px 16px', borderBottom: idx < filtered.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: '0 0 3px', fontSize: 14, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#64748b', fontSize: 12 }}>
                          <Ico.Globe /><span>{s.country}</span>
                          <span style={{ color: '#cbd5e1' }}>·</span>
                          <span>{s.product_type}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
                        <RiskBadge tag={s.risk_tag} />
                        <button onClick={() => softDelete(s.id, s.name)}
                          title="Remove"
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 7, background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', cursor: 'pointer', flexShrink: 0 }}>
                          <Ico.Trash />
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: 12, color: '#475569' }}>
                      {s.contact_person && <span style={{ fontWeight: 500 }}>{s.contact_person}</span>}
                      {s.email && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ico.Mail />{s.email}</div>}
                      {s.phone && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Ico.Phone />{s.phone}</div>}
                      {s.notes && <p style={{ margin: '4px 0 0', fontSize: 11, color: '#94a3b8', width: '100%', lineHeight: 1.4 }}>{s.notes}</p>}
                    </div>
                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                      <WhatsAppPresetButton
                        compact
                        preset="farmer_gps"
                        label="WhatsApp GPS"
                        phone={s.phone}
                        context={{
                          recipientName: s.name,
                          companyName: user?.companyName,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Modal overlay ──────────────────────────────────────────── */}
      {open && (
        <div onClick={closeModal} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', zIndex: 900, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', backdropFilter: 'blur(3px)', animation: 'nx-fadeIn 0.2s ease' }}>
          <div onClick={e => e.stopPropagation()}
            id="nx-sup-modal"
            style={{ background: '#fff', borderRadius: '20px 20px 0 0', width: '100%', maxWidth: 680, maxHeight: '90vh', overflow: 'auto', padding: '28px 32px', boxShadow: '0 -8px 40px rgba(15,23,42,0.18)', animation: 'nx-slideUp 0.28s cubic-bezier(0.34,1.3,0.64,1)' }}>

            {/* Modal header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>New Supplier</h2>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748b' }}>Add a supply chain partner to your EUDR compliance network</p>
              </div>
              <button onClick={closeModal}
                style={{ width: 34, height: 34, borderRadius: 10, background: '#f1f5f9', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#475569' }}>
                <Ico.Close />
              </button>
            </div>

            {/* Form error */}
            {formErr && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 13, color: '#b91c1c' }}>
                <Ico.Err />{formErr}
              </div>
            )}

            {/* Form grid */}
            <div id="nx-sup-form" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="Supplier Name *">
                  <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Coorg Estates Pvt Ltd" style={inputStyle}
                    onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                    onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
                </Field>
              </div>

              <Field label="Country *">
                <input value={form.country} onChange={e => set('country', e.target.value)} placeholder="e.g. India" style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
              </Field>

              <Field label="Product Type">
                <select value={form.product_type} onChange={e => set('product_type', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                  {['Coffee', 'Cocoa', 'Soy', 'Palm Oil', 'Rubber', 'Timber', 'Cattle', 'Other'].map(p => <option key={p}>{p}</option>)}
                </select>
              </Field>

              <Field label="Contact Person">
                <input value={form.contact_person} onChange={e => set('contact_person', e.target.value)} placeholder="Full name" style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
              </Field>

              <Field label="Email">
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="contact@supplier.com" style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
              </Field>

              <Field label="Phone">
                <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                  onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
              </Field>

              <Field label="Risk Assessment">
                <select value={form.risk_tag} onChange={e => set('risk_tag', e.target.value)} style={{ ...inputStyle, cursor: 'pointer' }}>
                  <option value="low">Low Risk</option>
                  <option value="medium">Medium Risk</option>
                  <option value="high">High Risk</option>
                  <option value="unverified">Unverified</option>
                </select>
              </Field>

              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="Notes">
                  <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Certifications, audit status, sourcing region, etc." rows={3}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
                    onFocus={e => { e.target.style.borderColor = '#0f4c3a'; e.target.style.boxShadow = '0 0 0 3px rgba(15,76,58,0.12)'; }}
                    onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }} />
                </Field>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 24 }}>
              <button onClick={closeModal} disabled={saving}
                style={{ padding: '10px 22px', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer', fontFamily: 'inherit' }}>
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 24px', background: saving ? '#94a3b8' : '#0f4c3a', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving ? 'none' : '0 2px 10px rgba(15,76,58,0.25)', transition: 'all 0.15s' }}>
                {saving ? <><Ico.Spin /> Saving…</> : <><Ico.Plus /> Add Supplier</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        @keyframes nx-fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes nx-slideUp { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes nx-pulse { 0%,100%{opacity:1} 50%{opacity:.6} }
        * { box-sizing: border-box; }

        /* ≤1023px: tablet */
        @media (max-width: 1023px) {
          #nx-sup-pad { padding: 16px 18px !important; }
          #nx-suppliers-stats { grid-template-columns: repeat(3,1fr) !important; }
        }

        /* ≤767px: mobile */
        @media (max-width: 767px) {
          #nx-suppliers-header { padding: 0 14px !important; }
          #nx-sup-header { height: auto !important; min-height: 58px !important; padding: 10px 0 !important; flex-wrap: wrap !important; }
          #nx-sup-subtitle { display: none !important; }
          #nx-sup-pad { padding: 12px 14px !important; gap: 12px !important; }
          #nx-suppliers-stats { grid-template-columns: 1fr 1fr !important; gap: 8px !important; }
          #nx-suppliers-search { width: 100% !important; }
          #nx-sup-modal { padding: 20px 16px calc(20px + env(safe-area-inset-bottom, 0px)) !important; border-radius: 18px 18px 0 0 !important; }
          #nx-sup-form { grid-template-columns: 1fr !important; }
          #nx-sup-desk-table { display: none !important; }
          #nx-sup-mob-cards  { display: flex !important; }
          .nx-sup-btn-label  { display: none !important; }
        }

        /* ≤479px: small phone */
        @media (max-width: 479px) {
          #nx-suppliers-stats { grid-template-columns: 1fr 1fr !important; }
          #nx-sup-header h1   { font-size: 14px !important; }
          #nx-sup-modal > div:last-child { flex-direction: column !important; }
        }
      `}</style>
    </div>
  );
}
