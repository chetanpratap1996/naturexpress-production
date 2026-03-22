'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { LimitWarning } from '@/components/PlanGate';

// ─── Inline plan limits check (no hooks/ folder) ──────────────────────────────
function usePlanLimits(userId: string, plan: string) {
  const [gate, setGate] = useState({ allowed: true, used: 0, max: 9999, pct: 0, nearLimit: false, atLimit: false });
  const [limits, setLimits] = useState<{ plan: string; max_shipments: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      supabase.from('plan_limits').select('plan,max_shipments').eq('plan', plan).single(),
      supabase.from('shipments').select('id', { count: 'exact', head: true }).eq('user_id', userId).is('deleted_at', null),
    ]).then(([limRes, shipRes]) => {
      const max = limRes.data?.max_shipments ?? 9999;
      const used = shipRes.count ?? 0;
      const pct = max > 0 ? Math.round((used / max) * 100) : 0;
      setLimits(limRes.data as { plan: string; max_shipments: number } | null);
      setGate({ allowed: used < max, used, max, pct, nearLimit: pct >= 80 && pct < 100, atLimit: used >= max });
      setLoading(false);
    });
  }, [userId, plan]);

  return { gate, limits, loading };
}

// ─── EUDR product types with HS code hints ────────────────────────────────────
const PRODUCTS: { label: string; value: string; hs: string }[] = [
  { label: 'Coffee',   value: 'Coffee',   hs: '0901.11' },
  { label: 'Cocoa',    value: 'Cocoa',    hs: '1801.00' },
  { label: 'Soy',      value: 'Soy',      hs: '1201.90' },
  { label: 'Palm Oil', value: 'Palm Oil', hs: '1511.10' },
  { label: 'Timber',   value: 'Timber',   hs: '4403.00' },
  { label: 'Rubber',   value: 'Rubber',   hs: '4001.10' },
  { label: 'Cattle',   value: 'Cattle',   hs: '0102.21' },
  { label: 'Other',    value: 'Other',    hs: '—' },
];

const EU_COUNTRIES = [
  'Austria','Belgium','Bulgaria','Croatia','Cyprus','Czech Republic','Denmark',
  'Estonia','Finland','France','Germany','Greece','Hungary','Ireland','Italy',
  'Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal',
  'Romania','Slovakia','Slovenia','Spain','Sweden',
];

// ─── Inline SVGs ──────────────────────────────────────────────────────────────
const IcoBack = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>;
const IcoInfo = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>;
const IcoUp   = () => <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;

export default function NewShipmentPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const { gate, limits, loading: limitsLoading } = usePlanLimits(user?.id ?? '', user?.plan ?? 'Free');

  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [form, setForm]     = useState({
    shipment_name:       '',
    product_type:        'Coffee',
    destination_country: 'Germany',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value }));
    setError(null);
  };

  const selectedProduct = PRODUCTS.find(p => p.value === form.product_type);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.shipment_name.trim()) { setError('Shipment name is required'); return; }
    if (gate.atLimit) { setError('Shipment limit reached. Please upgrade your plan.'); return; }
    setSaving(true); setError(null);
    try {
      const { data, error: err } = await supabase
        .from('shipments')
        .insert({
          user_id:             user!.id,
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

      // Audit log
      await supabase.from('audit_log').insert({
        user_id:    user!.id,
        action:     'SHIPMENT_CREATED',
        table_name: 'shipments',
        record_id:  data.id,
        new_values: { shipment_name: form.shipment_name, product_type: form.product_type, destination_country: form.destination_country },
      });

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
  const focusIn  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#1a56db'; e.target.style.background = '#fff'; e.target.style.boxShadow = '0 0 0 3px rgba(26,86,219,0.1)'; };
  const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = '#e2e8f0'; e.target.style.background = '#f8fafc'; e.target.style.boxShadow = 'none'; };
  const lbl: React.CSSProperties = { display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 };

  if (loading || limitsLoading) return (
    <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8faff', fontFamily: "'Inter','DM Sans',system-ui,sans-serif" }}>

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '0 32px' }}>
        <div style={{ maxWidth: 740, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => router.push('/shipments/list')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#64748b', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '6px 10px', borderRadius: 8, transition: 'background 0.15s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#f1f5f9'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}>
            <IcoBack /> Shipments
          </button>
          <svg width="5" height="5" viewBox="0 0 5 5" fill="#cbd5e1"><circle cx="2.5" cy="2.5" r="2.5"/></svg>
          <h1 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: 0 }}>New Shipment</h1>
        </div>
      </div>

      <div style={{ maxWidth: 740, margin: '0 auto', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Plan limit warning */}
        <LimitWarning gate={gate} noun="Shipments" />

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* ── Shipment details card ────────────────────────────────────────── */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f1f5f9' }}>
              <h2 style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', margin: '0 0 3px' }}>Shipment Details</h2>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>You can add farmers and run satellite checks after creating the shipment</p>
            </div>

            <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
              {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '11px 14px', fontSize: 13, color: '#b91c1c' }}>
                  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  {error}
                </div>
              )}

              <div>
                <label style={lbl}>Shipment Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  style={inp} autoFocus
                  placeholder="e.g. March 2026 — Hamburg Coffee Export"
                  value={form.shipment_name}
                  onChange={set('shipment_name')}
                  onFocus={focusIn} onBlur={focusOut}
                />
                {limits && (
                  <p style={{ fontSize: 11, color: gate.nearLimit ? '#d97706' : '#94a3b8', margin: '5px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                    {gate.nearLimit && <IcoInfo />}
                    {gate.used} of {gate.max} shipments used on {limits.plan} plan
                  </p>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={lbl}>Product Type</label>
                  <select
                    style={{ ...inp, appearance: 'none' }}
                    value={form.product_type}
                    onChange={set('product_type')}
                    onFocus={focusIn} onBlur={focusOut}>
                    {PRODUCTS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                  {selectedProduct && selectedProduct.hs !== '—' && (
                    <p style={{ fontSize: 11, color: '#1a56db', margin: '5px 0 0', fontWeight: 600 }}>
                      HS Code: {selectedProduct.hs}
                    </p>
                  )}
                </div>
                <div>
                  <label style={lbl}>Destination Country (EU)</label>
                  <select
                    style={{ ...inp, appearance: 'none' }}
                    value={form.destination_country}
                    onChange={set('destination_country')}
                    onFocus={focusIn} onBlur={focusOut}>
                    {EU_COUNTRIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* ── Next steps info box ──────────────────────────────────────────── */}
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <IcoInfo />
              <p style={{ fontSize: 13, fontWeight: 700, color: '#1e40af', margin: 0 }}>What happens next</p>
            </div>
            <ol style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { n: 1, text: 'Add farmers individually or import via CSV bulk upload' },
                { n: 2, text: 'Run satellite deforestation checks for all farm plots' },
                { n: 3, text: 'Generate DDS XML for EU TRACES NT submission' },
                { n: 4, text: 'Download compliance certificate to share with your EU buyer' },
              ].map(step => (
                <li key={step.n} style={{ fontSize: 13, color: '#1d4ed8', lineHeight: 1.5 }}>{step.text}</li>
              ))}
            </ol>
          </div>

          {/* ── Action bar ──────────────────────────────────────────────────── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14 }}>
            <button type="button" onClick={() => router.push('/shipments/list')}
              style={{ padding: '10px 18px', background: 'none', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, fontWeight: 600, color: '#64748b', cursor: 'pointer', fontFamily: 'inherit' }}>
              Cancel
            </button>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => router.push('/shipments')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer', fontFamily: 'inherit' }}>
                <IcoUp /> Import from CSV instead
              </button>
              <button type="submit" disabled={saving || gate.atLimit}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 24px', background: saving || gate.atLimit ? '#94a3b8' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: saving || gate.atLimit ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: saving || gate.atLimit ? 'none' : '0 4px 16px rgba(26,86,219,0.4)', transition: 'all 0.15s' }}>
                {saving
                  ? <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Creating…</>
                  : gate.atLimit
                    ? '🔒 Limit Reached'
                    : 'Create Shipment →'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
