'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

const PRODUCT_TYPES = ['Coffee', 'Cocoa', 'Soy', 'Palm Oil', 'Timber', 'Rubber', 'Cattle', 'Other'];
const EU_COUNTRIES = ['Germany', 'France', 'Italy', 'Netherlands', 'Belgium', 'Spain', 'Sweden', 'Denmark', 'Austria', 'Poland', 'Finland', 'Portugal', 'Czech Republic', 'Romania', 'Hungary'];

export default function NewShipmentPage() {
  const router = useRouter();
  const { user, loading } = useApp();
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
    setSaving(true); setError(null);
    try {
      const { data, error: e } = await supabase.from('shipments').insert({
        user_id: user!.id,
        shipment_name: form.shipment_name.trim(),
        product_type: form.product_type,
        destination_country: form.destination_country,
        farmer_count: 0,
        total_land_area: 0,
        status: 'draft',
        payment_status: 'unpaid',
        amount_paid: 0,
      }).select('id').single();
      if (e) throw e;
      router.push(`/shipments/${data.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create shipment');
    } finally {
      setSaving(false);
    }
  }

  const inp = 'w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none';

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" /></div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/shipments/list')} className="text-gray-500 hover:text-gray-700 text-sm">← Shipments</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">New shipment</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Shipment details</h2>
            <p className="text-xs text-gray-500 mt-0.5">You can add farmers after creating the shipment</p>
          </div>

          <div className="px-6 py-5 space-y-5">
            {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Shipment name *</label>
              <input className={inp} placeholder="e.g. March 2026 — Hamburg Export"
                value={form.shipment_name} onChange={set('shipment_name')} autoFocus />
              <p className="text-xs text-gray-400 mt-1">Use a name you can easily identify later</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Product type</label>
                <select className={inp} value={form.product_type} onChange={set('product_type')}>
                  {PRODUCT_TYPES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Destination country</label>
                <select className={inp} value={form.destination_country} onChange={set('destination_country')}>
                  {EU_COUNTRIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 text-sm text-blue-700">
              <p className="font-semibold text-blue-900 mb-1">Next steps after creating:</p>
              <ol className="space-y-1 text-xs list-decimal list-inside">
                <li>Add farmers individually or via bulk CSV upload</li>
                <li>Run satellite deforestation checks</li>
                <li>Generate DDS XML for EU TRACES NT submission</li>
              </ol>
            </div>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <button type="button" onClick={() => router.push('/shipments/list')}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">
              Cancel
            </button>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => router.push('/shipments')}
                className="px-4 py-2 border border-green-600 text-green-700 rounded-lg text-sm font-medium hover:bg-green-50">
                Use CSV upload instead
              </button>
              <button type="submit" disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50">
                {saving ? <><div className="animate-spin h-4 w-4 rounded-full border-2 border-white border-t-transparent" /> Creating…</> : 'Create shipment →'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
