'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── DB schema: suppliers table columns ──────────────────────────────────────
// id, user_id, name, country, product_type, contact_person, email, phone,
// risk_tag, notes, created_at, updated_at, deleted_at

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const IcoSearch  = () => <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const IcoPlus    = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IcoTrash   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>;
const IcoUsers   = () => <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const IcoClose   = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

const RISK_COLORS: Record<string, [string, string]> = {
  Low:    ['#dcfce7', '#15803d'],
  Medium: ['#fef3c7', '#92400e'],
  High:   ['#fee2e2', '#b91c1c'],
};

interface SupplierRow {
  id: string;
  name: string;
  country: string | null;
  product_type: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  risk_tag: string | null;
  notes: string | null;
  created_at: string;
}

const Skel = ({ h = 14, w = '100%' }: { h?: number; w?: string }) => (
  <div style={{ height: h, width: w, borderRadius: 6, background: 'linear-gradient(90deg,#f1f5f9 25%,#e4eaf4 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'nx-shimmer 1.4s ease infinite' }} />
);

export default function SuppliersPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([]);
  const [busy, setBusy]       = useState(true);
  const [search, setSearch]   = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [form, setForm]       = useState({
    name: '', country: 'India', product_type: 'Coffee',
    contact_person: '', email: '', phone: '', risk_tag: 'Low', notes: '',
  });

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  async function loadSuppliers() {
    if (!user?.id) return;
    setBusy(true);
    const { data } = await supabase
      .from('suppliers')
      .select('id,name,country,product_type,contact_person,email,phone,risk_tag,notes,created_at')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    setSuppliers((data ?? []) as SupplierRow[]);
    setBusy(false);
  }

  useEffect(() => { loadSuppliers(); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError('Supplier name is required'); return; }
    if (!user?.id) return;
    const uid = user.id;
    setSaving(true); setError(null);
    try {
      const { error: err } = await supabase.from('suppliers').insert({
        user_id:        uid,
        name:           form.name.trim(),
        country:        form.country || null,
        product_type:   form.product_type || null,
        contact_person: form.contact_person || null,
        email:          form.email || null,
        phone:          form.phone || null,
        risk_tag:       form.risk_tag,
        notes:          form.notes || null,
      });
      if (err) throw err;
      setShowAdd(false);
      setForm({ name: '', country: 'India', product_type: 'Coffee', contact_person: '', email: '', phone: '', risk_tag: 'Low', notes: '' });
      loadSuppliers();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'Failed to add supplier'); }
    finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this supplier?')) return;
    await supabase.from('suppliers').update({ deleted_at: new Date().toISOString() }).eq('id', id);
    setSuppliers(prev => prev.filter(s => s.id !== id));
  }

  const filtered = suppliers.filter(s =>
    !search ||
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.country ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (s.contact_person ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const inp: React.CSSProperties = {
    width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 13, color: '#0f172a', background: '#f8fafc', outline: 'none',
    fontFamily: 'inherit', boxSizing: 'border-box', transition: 'border-color 0.15s',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 7 };
  const C: React.CSSProperties = { background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' };

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter',system-ui,sans-serif" }}>

      {/* ── Add supplier modal ──────────────────────────────────── */}
      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)', padding: 16 }}>
          <div style={{ width: '100%', maxWidth: 520, background: '#fff', borderRadius: 20, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Add supplier</h2>
              <button onClick={() => { setShowAdd(false); setError(null); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 4 }}><IcoClose /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '65vh', overflowY: 'auto' }}>
                {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>{error}</div>}
                <div>
                  <label style={lbl}>Supplier name <span style={{ color: '#ef4444' }}>*</span></label>
                  <input style={inp} value={form.name} onChange={set('name')} onFocus={focusIn} onBlur={focusOut} placeholder="e.g. Coorg Farmers Cooperative" autoFocus />
                </div>
                <div id="nx-modal-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={lbl}>Country</label>
                    <input style={inp} value={form.country} onChange={set('country')} onFocus={focusIn} onBlur={focusOut} placeholder="India" />
                  </div>
                  <div>
                    <label style={lbl}>Product type</label>
                    <select style={{ ...inp, appearance: 'none' }} value={form.product_type} onChange={set('product_type')} onFocus={focusIn} onBlur={focusOut}>
                      {['Coffee','Cocoa','Soy','Palm Oil','Timber','Rubber','Other'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Contact person</label>
                    <input style={inp} value={form.contact_person} onChange={set('contact_person')} onFocus={focusIn} onBlur={focusOut} placeholder="Rajesh Kumar" />
                  </div>
                  <div>
                    <label style={lbl}>Risk level</label>
                    <select style={{ ...inp, appearance: 'none' }} value={form.risk_tag} onChange={set('risk_tag')} onFocus={focusIn} onBlur={focusOut}>
                      {['Low','Medium','High'].map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Email</label>
                    <input style={inp} type="email" value={form.email} onChange={set('email')} onFocus={focusIn} onBlur={focusOut} placeholder="supplier@company.com" />
                  </div>
                  <div>
                    <label style={lbl}>Phone</label>
                    <input style={inp} value={form.phone} onChange={set('phone')} onFocus={focusIn} onBlur={focusOut} placeholder="+91 98765 43210" />
                  </div>
                </div>
                <div>
                  <label style={lbl}>Notes</label>
                  <textarea style={{ ...inp, resize: 'none', lineHeight: 1.5 } as React.CSSProperties} rows={2} value={form.notes} onChange={set('notes')} onFocus={focusIn} onBlur={focusOut} placeholder="Any notes about this supplier…" />
                </div>
              </div>
              <div style={{ padding: '14px 24px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => { setShowAdd(false); setError(null); }}
                  style={{ padding: '9px 18px', background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  style={{ padding: '9px 22px', background: saving ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving ? 'none' : '0 2px 10px rgba(26,86,219,0.3)' }}>
                  {saving ? 'Adding…' : 'Add supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Topbar ──────────────────────────────────────────────── */}
      <header style={{ height: 60, background: '#fff', borderBottom: '1px solid #e4eaf4', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <div>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>Suppliers</h1>
          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{suppliers.length} suppliers in your supply chain</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 7, background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 10px rgba(26,86,219,0.28)' }}>
          <IcoPlus /><span className="nx-btn-label">Add supplier</span>
        </button>
      </header>

      <div id="nx-sup-pad" style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Search bar ──────────────────────────────────────────── */}
        <div style={{ position: 'relative', maxWidth: 360 }}>
          <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}><IcoSearch /></div>
          <input
            type="text" placeholder="Search suppliers…" value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ ...inp, paddingLeft: 38, width: '100%', maxWidth: 360 }}
            onFocus={e => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; }}
            onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; }}
          />
        </div>

        {/* ── Table ──────────────────────────────────────────────── */}
        <div style={{ ...C, overflow: 'hidden' }}>
          {busy ? (
            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1,2,3,4].map(i => <Skel key={i} h={44} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '60px 24px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}><IcoUsers /></div>
              <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 6px' }}>
                {search ? 'No suppliers match your search' : 'No suppliers yet'}
              </p>
              <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 18px' }}>Add your coffee suppliers for EUDR supply chain tracking</p>
              {!search && (
                <button onClick={() => setShowAdd(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 20px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <IcoPlus /> Add first supplier
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Table header */}
              <div id="nx-sup-thead" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr 80px 32px', padding: '10px 20px', background: '#fafbfd', borderBottom: '1px solid #f0f4ff', gap: 8 }}>
                {['Supplier','Country','Type','Contact','Risk',''].map(h => (
                  <span key={h} style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{h}</span>
                ))}
              </div>
              {/* Rows */}
              {filtered.map(s => {
                const [rBg, rFg] = RISK_COLORS[s.risk_tag ?? 'Low'] ?? RISK_COLORS.Low;
                return (
                  <div key={s.id} id="nx-sup-row"
                    style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr 80px 32px', padding: '13px 20px', gap: 8, borderBottom: '1px solid #f8fafc', alignItems: 'center', transition: 'background 0.1s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#f8fafc'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', margin: '0 0 1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</p>
                      {s.email && <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{s.email}</p>}
                    </div>
                    <span style={{ fontSize: 12, color: '#475569' }}>{s.country ?? '—'}</span>
                    <span style={{ fontSize: 12, color: '#475569' }}>{s.product_type ?? '—'}</span>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 12, color: '#374151', margin: '0 0 1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.contact_person ?? '—'}</p>
                      {s.phone && <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{s.phone}</p>}
                    </div>
                    <span style={{ display: 'inline-block', padding: '3px 10px', background: rBg, color: rFg, borderRadius: 20, fontSize: 11, fontWeight: 700 }}>{s.risk_tag ?? 'Low'}</span>
                    <button onClick={() => handleDelete(s.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e1', padding: 4, display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#ef4444'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#cbd5e1'; }}>
                      <IcoTrash />
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* ══ ENTERPRISE RESPONSIVE CSS — 5 breakpoints ═══════════ */}
      <style>{`
        @keyframes nx-spin    { to { transform: rotate(360deg); } }
        @keyframes nx-shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        * { box-sizing: border-box; }

        /* 1280px+ large desktop */
        @media (min-width: 1280px) {
          #nx-sup-pad { padding: 24px 40px !important; }
        }

        /* 768–1023px tablet landscape */
        @media (max-width: 1023px) {
          #nx-sup-pad { padding: 16px 20px !important; }
          #nx-sup-thead, #nx-sup-row { grid-template-columns: 2fr 1fr 1fr 80px 32px !important; }
          #nx-sup-thead > span:nth-child(4),
          #nx-sup-row > div:nth-child(4) { display: none !important; }
          header { padding: 0 20px !important; }
        }

        /* 640–767px tablet portrait */
        @media (max-width: 767px) {
          #nx-sup-pad { padding: 12px 14px !important; gap: 12px !important; }
          #nx-sup-thead, #nx-sup-row { grid-template-columns: 2fr 1fr 80px 32px !important; }
          #nx-sup-thead > span:nth-child(3),
          #nx-sup-thead > span:nth-child(4),
          #nx-sup-row > span:nth-child(3),
          #nx-sup-row > div:nth-child(4) { display: none !important; }
          #nx-modal-grid { grid-template-columns: 1fr !important; }
          header { padding: 0 14px !important; }
          .nx-btn-label { display: none !important; }
        }

        /* 480–639px large phone */
        @media (max-width: 639px) {
          #nx-sup-thead, #nx-sup-row { grid-template-columns: 1fr 80px 32px !important; }
          #nx-sup-thead > span:nth-child(2),
          #nx-sup-row > span:first-of-type { display: none !important; }
          header { padding: 0 12px !important; }
        }

        /* 320–479px small phone */
        @media (max-width: 479px) {
          #nx-sup-pad { padding: 10px 12px !important; }
          header { height: 54px !important; }
        }
      `}</style>
    </div>
  );
}
