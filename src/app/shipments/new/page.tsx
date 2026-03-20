'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { LimitWarning } from '@/components/PlanGate';

// ─── Inline plan limits (no hooks/ folder needed) ─────────────────────────────
function usePlanLimits(userId: string, plan: string) {
  const [canCreateShipment, setCanCreate] = useState({ allowed: true, used: 0, max: 9999, pct: 0, nearLimit: false, atLimit: false });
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
      setCanCreate({ allowed: used < max, used, max, pct, nearLimit: pct >= 80 && pct < 100, atLimit: used >= max });
      setLoading(false);
    });
  }, [userId, plan]);

  return { canCreateShipment, limits, loading };
}

const PRODUCT_TYPES = ['Coffee', 'Cocoa', 'Soy', 'Palm Oil', 'Timber', 'Rubber', 'Cattle', 'Other'];
const EU_COUNTRIES = ['Germany', 'France', 'Italy', 'Netherlands', 'Belgium', 'Spain', 'Sweden', 'Denmark', 'Austria', 'Poland', 'Finland', 'Portugal', 'Czech Republic', 'Romania', 'Hungary'];

export default function NewShipmentPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const { canCreateShipment, limits, loading: limitsLoading } = usePlanLimits(user?.id ?? '', user?.plan ?? 'Free');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    shipment_name: '',
    product_type: 'Coffee',
    destination_country: 'Germany',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.shipment_name.trim()) { setError('Shipment name is required'); return; }
    if (canCreateShipment.atLimit) { setError('Shipment limit reached. Please upgrade your plan.'); return; }
    setSaving(true); setError(null);
    try {
      const { data, error: err } = await supabase.from('shipments').insert({
        user_id: user!.id,
        shipment_name: form.shipment_name.trim(),
        product_type: form.product_type,
        destination_country: form.destination_country,
        farmer_count: 0, total_land_area: 0,
        status: 'draft', payment_status: 'unpaid', amount_paid: 0,
      }).select('id').single();
      if (err) throw err;
      router.push(`/shipments/${data.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create shipment');
    } finally { setSaving(false); }
  }

  const inp = 'w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-gray-50 focus:bg-white transition-all';

  if (loading || limitsLoading) return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #c7d7fd', borderTopColor: '#1a56db', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} />
    </div>
  );
  if (!user) return null;

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4ff', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #e4eaf4', padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
        <button onClick={() => router.push('/shipments/list')}
          style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 8, padding: '6px 12px', fontSize: 12, color: '#475569', cursor: 'pointer', fontWeight: 500 }}>
          ← Shipments
        </button>
        <span style={{ color: '#e4eaf4' }}>›</span>
        <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0f172a' }}>New shipment</h1>
      </header>

      <main style={{ maxWidth: 600, margin: '0 auto', padding: '24px' }}>

        {/* Limit warning */}
        <LimitWarning gate={canCreateShipment} noun="Shipments" />

        <div style={{ background: '#fff', border: '1px solid #e4eaf4', borderRadius: 14, overflow: 'hidden', boxShadow: '0 1px 4px rgba(15,23,42,0.05)' }}>
          <div style={{ padding: '18px 22px', borderBottom: '1px solid #f0f4ff' }}>
            <h2 style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>Shipment details</h2>
            <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>You can add farmers after creating the shipment</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {error && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#b91c1c' }}>
                  {error}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                  Shipment name *
                </label>
                <input className={inp} placeholder="e.g. March 2026 — Hamburg Export"
                  value={form.shipment_name} onChange={set('shipment_name')} autoFocus
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #e4eaf4', borderRadius: 10, fontSize: 13, background: '#f8fafc', outline: 'none' }} />
                {limits && (
                  <p style={{ margin: '4px 0 0', fontSize: 10, color: '#94a3b8' }}>
                    {canCreateShipment.used} of {canCreateShipment.max} shipments used on {limits.plan} plan
                  </p>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Product type</label>
                  <select value={form.product_type} onChange={set('product_type')}
                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #e4eaf4', borderRadius: 10, fontSize: 13, background: '#f8fafc', outline: 'none' }}>
                    {PRODUCT_TYPES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>Destination</label>
                  <select value={form.destination_country} onChange={set('destination_country')}
                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #e4eaf4', borderRadius: 10, fontSize: 13, background: '#f8fafc', outline: 'none' }}>
                    {EU_COUNTRIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* Info box */}
              <div style={{ background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 10, padding: '12px 14px', fontSize: 12, color: '#1d4ed8' }}>
                <p style={{ margin: '0 0 4px', fontWeight: 700 }}>Next steps after creating:</p>
                <ol style={{ margin: 0, paddingLeft: 16, lineHeight: 1.8 }}>
                  <li>Add farmers individually or via CSV bulk upload</li>
                  <li>Run satellite deforestation checks</li>
                  <li>Generate DDS XML for EU TRACES NT</li>
                </ol>
              </div>
            </div>

            <div style={{ padding: '14px 22px', background: '#fafbfd', borderTop: '1px solid #f0f4ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button type="button" onClick={() => router.push('/shipments/list')}
                style={{ background: '#f8fafc', border: '1px solid #e4eaf4', borderRadius: 9, padding: '9px 18px', fontSize: 13, fontWeight: 600, color: '#64748b', cursor: 'pointer' }}>
                Cancel
              </button>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => router.push('/shipments')}
                  style={{ background: '#f0f4ff', border: '1px solid #c7d7fd', borderRadius: 9, padding: '9px 16px', fontSize: 13, fontWeight: 600, color: '#1a56db', cursor: 'pointer' }}>
                  Use CSV instead
                </button>
                <button type="submit" disabled={saving || canCreateShipment.atLimit}
                  style={{ background: canCreateShipment.atLimit ? '#f1f5f9' : 'linear-gradient(135deg,#1a56db,#3b82f6)', color: canCreateShipment.atLimit ? '#94a3b8' : '#fff', border: 'none', borderRadius: 9, padding: '9px 20px', fontSize: 13, fontWeight: 700, cursor: canCreateShipment.atLimit ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 7, boxShadow: canCreateShipment.atLimit ? 'none' : '0 2px 8px rgba(26,86,219,0.22)' }}>
                  {saving ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'nx-spin .7s linear infinite' }} /> Creating…</> : canCreateShipment.atLimit ? '🔒 Limit reached' : 'Create shipment →'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
      <style>{`@keyframes nx-spin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>
    </div>
  );
}
