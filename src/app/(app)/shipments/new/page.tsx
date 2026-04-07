'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

// ─── Live plan limit check ────────────────────────────────────────────────────
function usePlanLimits(userId: string, plan: string) {
  const [gate, setGate] = useState({ allowed: true, used: 0, max: 9999, pct: 0, nearLimit: false, atLimit: false });
  const [planName, setPlanName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      supabase.from('plan_limits').select('plan,max_shipments').eq('plan', plan).single(),
      supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('user_id', userId).is('deleted_at', null),
    ]).then(([limRes, shipRes]) => {
      const max  = limRes.data?.max_shipments ?? 9999;
      const used = shipRes.count ?? 0;
      const pct  = max > 0 ? Math.round((used / max) * 100) : 0;
      setPlanName(limRes.data?.plan ?? null);
      setGate({ allowed: used < max, used, max, pct, nearLimit: pct >= 80 && pct < 100, atLimit: used >= max });
      setChecking(false);
    });
  }, [userId, plan]);

  return { gate, planName, checking };
}

// ─── EUDR commodities with HS codes ──────────────────────────────────────────
const PRODUCTS = [
  { label: 'Coffee',   value: 'Coffee',   hs: '0901.11', emoji: '☕' },
  { label: 'Cocoa',    value: 'Cocoa',    hs: '1801.00', emoji: '🍫' },
  { label: 'Soy',      value: 'Soy',      hs: '1201.90', emoji: '🌱' },
  { label: 'Palm Oil', value: 'Palm Oil', hs: '1511.10', emoji: '🌴' },
  { label: 'Timber',   value: 'Timber',   hs: '4403.00', emoji: '🪵' },
  { label: 'Rubber',   value: 'Rubber',   hs: '4001.10', emoji: '🌿' },
  { label: 'Cattle',   value: 'Cattle',   hs: '0102.21', emoji: '🐄' },
  { label: 'Other',    value: 'Other',    hs: '—',       emoji: '📦' },
];

const EU_COUNTRIES = [
  'Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark',
  'Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy',
  'Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal',
  'Romania','Slovakia','Slovenia','Spain','Sweden',
];

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const IcoBack = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoInfo = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const IcoUp   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IcoCheck = () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IcoLock  = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;

export default function NewShipmentPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const { gate, planName, checking } = usePlanLimits(user?.id ?? '', user?.plan ?? 'Free');

  const [saving, setSaving]  = useState(false);
  const [error, setError]    = useState<string | null>(null);
  const [form, setForm]      = useState({
    shipment_name:       '',
    product_type:        'Coffee',
    destination_country: 'Germany',
  });

  useEffect(() => { if (!loading && !user) router.push('/login'); }, [user, loading, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value }));
    setError(null);
  };

  const selectedProduct = PRODUCTS.find(p => p.value === form.product_type);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.shipment_name.trim()) { setError('Shipment name is required'); return; }
    if (gate.atLimit) { setError('Shipment limit reached on your plan. Please upgrade.'); return; }
    if (!user?.id) return;
    const uid = user.id;

    setSaving(true); setError(null);
    try {
      const { data, error: err } = await supabase
        .from('shipments')
        .insert({
          user_id:             uid,
          shipment_name:       form.shipment_name.trim(),
          product_type:        form.product_type,
          destination_country: form.destination_country,
          farmer_count:        0,
          total_land_area:     0,
          status:              'draft',
          payment_status:      'unpaid',
          amount_paid:         0,
        })
        .select('id')
        .single();
      if (err) throw err;

      // Audit log — fire-and-forget
      supabase.from('audit_log').insert({
        user_id:    uid,
        action:     'SHIPMENT_CREATED',
        table_name: 'shipments',
        record_id:  data.id,
        new_values: {
          shipment_name:       form.shipment_name.trim(),
          product_type:        form.product_type,
          destination_country: form.destination_country,
        },
      }).then(() => {});

      router.push(`/shipments/${data.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create shipment');
    } finally {
      setSaving(false);
    }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 11,
    fontSize: 14, color: '#0f172a', background: '#f8fafc', outline: 'none',
    transition: 'all 0.15s', fontFamily: 'inherit', boxSizing: 'border-box',
  };
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)';
  };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none';
  };
  const lbl: React.CSSProperties = {
    display: 'block', fontSize: 11, fontWeight: 700, color: '#374151',
    textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8,
  };

  if (loading || checking) return (
    <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div id="nx-new-header" style={{ maxWidth: 720, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '6px 10px', borderRadius: 8, transition: 'background 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
            <IcoBack /> Shipments
          </button>
          <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>New Shipment</h1>
          {/* Plan badge with usage */}
          {planName && (
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11, color: gate.atLimit ? '#b91c1c' : gate.nearLimit ? '#92400e' : '#64748b' }}>
                {gate.used}/{gate.max} shipments
              </span>
              <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10, background: gate.atLimit ? '#fee2e2' : gate.nearLimit ? '#fef3c7' : '#f1f5f9', color: gate.atLimit ? '#b91c1c' : gate.nearLimit ? '#92400e' : '#64748b' }}>
                {planName}
              </span>
            </div>
          )}
        </div>
      </div>

      <div id="nx-new-pad" style={{ maxWidth: 720, margin: '0 auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Hard limit banner ──────────────────────────────────────────────── */}
        {gate.atLimit && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 14, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flexShrink: 0 }}><IcoLock /></div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: '0 0 3px', fontSize: 14, fontWeight: 700, color: '#b91c1c' }}>Shipment limit reached</p>
              <p style={{ margin: 0, fontSize: 13, color: '#7f1d1d' }}>
                You have used all {gate.max} shipments on the {planName} plan. Upgrade to add more.
              </p>
            </div>
            <button onClick={() => router.push('/upgrade')}
              style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 9, padding: '9px 18px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 }}>
              Upgrade →
            </button>
          </div>
        )}

        {/* ── Near-limit warning ─────────────────────────────────────────────── */}
        {gate.nearLimit && !gate.atLimit && (
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14, padding: '13px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <IcoInfo />
            <p style={{ margin: 0, fontSize: 13, color: '#92400e' }}>
              <strong>{gate.used} of {gate.max} shipments used</strong> on {planName} plan — {gate.max - gate.used} remaining.{' '}
              <span style={{ color: '#1a56db', cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }} onClick={() => router.push('/upgrade')}>Upgrade for more</span>
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* ── Main card ─────────────────────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9', background: '#fafbff' }}>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Shipment details</h2>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>
                You can add farmers and run satellite checks after creating the shipment
              </p>
            </div>

            <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

              {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 11, padding: '11px 14px', fontSize: 13, color: '#b91c1c' }}>
                  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  {error}
                </div>
              )}

              {/* Shipment name */}
              <div>
                <label style={lbl}>
                  Shipment name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  style={inp} autoFocus
                  placeholder="e.g. March 2026 — Hamburg Coffee Export"
                  value={form.shipment_name}
                  onChange={set('shipment_name')}
                  onFocus={focusIn} onBlur={focusOut}
                  maxLength={120}
                />
                <p style={{ margin: '5px 0 0', fontSize: 11, color: '#94a3b8' }}>
                  Give it a memorable name. This appears on the DDS and compliance certificate.
                </p>
              </div>

              {/* Product type + Destination */}
              <div id="nx-form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={lbl}>Product type</label>
                  <select style={{ ...inp, appearance: 'none', cursor: 'pointer', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                    value={form.product_type} onChange={set('product_type')} onFocus={focusIn} onBlur={focusOut}>
                    {PRODUCTS.map(p => <option key={p.value} value={p.value}>{p.emoji} {p.label}</option>)}
                  </select>
                  {selectedProduct && selectedProduct.hs !== '—' && (
                    <p style={{ margin: '5px 0 0', fontSize: 11, color: '#1a56db', fontWeight: 600 }}>
                      HS Code: {selectedProduct.hs} · Covered by EU Reg. 2023/1115
                    </p>
                  )}
                </div>
                <div>
                  <label style={lbl}>EU destination country</label>
                  <select style={{ ...inp, appearance: 'none', cursor: 'pointer', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
                    value={form.destination_country} onChange={set('destination_country')} onFocus={focusIn} onBlur={focusOut}>
                    {EU_COUNTRIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                  <p style={{ margin: '5px 0 0', fontSize: 11, color: '#94a3b8' }}>
                    All 27 EU member states require a valid DDS from Jan 2025
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── What happens next ─────────────────────────────────────────────── */}
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <IcoInfo />
              <p style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', margin: 0 }}>What happens next</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { n: '1', text: 'Add farmers individually or bulk-import via CSV with GPS coordinates' },
                { n: '2', text: 'Run satellite deforestation checks — results in 24–48 hours via Sentinel-2' },
                { n: '3', text: 'Generate DDS XML for EU TRACES NT submission' },
                { n: '4', text: 'Download compliance certificate to share with your EU buyer' },
              ].map(step => (
                <div key={step.n} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#1a56db', color: '#fff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                    {step.n}
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#1d4ed8', lineHeight: 1.5 }}>{step.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── EUDR coverage checklist ───────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '16px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
              What NatureXpress verifies for this shipment
            </p>
            <div id="nx-checklist" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                'No deforestation after Dec 31, 2020',
                'Sentinel-2 satellite check per plot',
                'GPS coordinates verified',
                'Land area recorded in hectares',
                'Crop type & HS code mapped',
                'EU Reg. 2023/1115 compliant DDS',
                'TRACES NT XML generated',
                'Audit trail maintained',
              ].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <IcoCheck />
                  <span style={{ fontSize: 12, color: '#374151' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Action bar ───────────────────────────────────────────────────── */}
          <div id="nx-action-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14 }}>
            <button type="button" onClick={() => router.push('/shipments/list')}
              style={{ padding: '10px 18px', background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
              Cancel
            </button>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => router.push('/shipments')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                <IcoUp /> Bulk CSV instead
              </button>
              <button type="submit" disabled={saving || gate.atLimit}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px', background: saving || gate.atLimit ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving || gate.atLimit ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving || gate.atLimit ? 'none' : '0 4px 16px rgba(26,86,219,0.4)', transition: 'all 0.15s', whiteSpace: 'nowrap' }}
                onMouseEnter={e => { if (!saving && !gate.atLimit) (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; }}>
                {saving
                  ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Creating…</>
                  : gate.atLimit ? '🔒 Limit reached'
                  : 'Create Shipment →'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── Enterprise responsive CSS ──────────────────────────────────────── */}
      <style>{`
        @keyframes nx-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }

        @media (max-width: 767px) {
          #nx-new-pad    { padding: 16px 20px !important; }
          #nx-form-grid  { grid-template-columns: 1fr !important; }
          #nx-checklist  { grid-template-columns: 1fr !important; }
          #nx-action-bar { flex-direction: column !important; gap: 10px !important; }
          #nx-action-bar > button:first-child { width: 100% !important; }
          #nx-action-bar > div { width: 100% !important; }
          #nx-action-bar > div > button { flex: 1 !important; justify-content: center !important; }
        }

        @media (max-width: 479px) {
          #nx-new-pad    { padding: 12px 14px !important; }
          #nx-new-header { padding: 0 16px !important; }
        }
      `}</style>
    </div>
  );
}
