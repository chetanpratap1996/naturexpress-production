'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

const CROP_TYPES = ['Coffee', 'Cocoa', 'Soy', 'Palm Oil', 'Timber', 'Rubber', 'Cattle', 'Other'];
const INDIAN_STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Goa', 'Gujarat', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export default function AddFarmerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shipmentId } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    farmer_name: '', phone: '', village: '', district: '',
    state: 'Karnataka', gps_latitude: '', gps_longitude: '',
    land_area_hectares: '', plot_number: '', survey_number: '',
    crop_type: 'Coffee', certification: '', notes: '',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.farmer_name.trim()) { setError('Farmer name is required'); return; }
    const lat = parseFloat(form.gps_latitude);
    const lng = parseFloat(form.gps_longitude);
    const area = parseFloat(form.land_area_hectares);
    if (isNaN(lat) || lat < -90 || lat > 90) { setError('Invalid GPS latitude'); return; }
    if (isNaN(lng) || lng < -180 || lng > 180) { setError('Invalid GPS longitude'); return; }
    if (isNaN(area) || area <= 0) { setError('Invalid land area'); return; }

    setSaving(true); setError(null);
    try {
      const { error: e } = await supabase.from('shipment_farmers').insert({
        shipment_id: shipmentId,
        user_id: user!.id,
        farmer_name: form.farmer_name.trim(),
        phone: form.phone || null,
        village: form.village || null,
        district: form.district || null,
        state: form.state || null,
        gps_latitude: lat,
        gps_longitude: lng,
        land_area_hectares: area,
        plot_number: form.plot_number || null,
        survey_number: form.survey_number || null,
        crop_type: form.crop_type,
        certification: form.certification || null,
        notes: form.notes || null,
        gps_verified: false,
        satellite_status: 'pending',
        deforestation_detected: false,
      });
      if (e) throw e;

      // Update farmer_count on shipment
      await supabase.rpc('trigger_satellite_check', {
        p_farmer_id: (await supabase.from('shipment_farmers').select('id').eq('shipment_id', shipmentId).eq('farmer_name', form.farmer_name.trim()).order('created_at', { ascending: false }).limit(1).single()).data?.id,
        p_user_id: user!.id,
      }).catch(() => {}); // non-blocking

      router.push(`/shipments/${shipmentId}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to add farmer');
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
          <button onClick={() => router.push(`/shipments/${shipmentId}`)} className="text-gray-500 hover:text-gray-700 text-sm">← Shipment</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">Add farmer</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">Farmer details</h2>
            <p className="text-xs text-gray-500 mt-0.5">Satellite check runs automatically after adding</p>
          </div>

          <div className="px-6 py-5 space-y-5">
            {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

            {/* Identity */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Full name *</label>
                <input className={inp} placeholder="Rajesh Kumar" value={form.farmer_name} onChange={set('farmer_name')} autoFocus />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Phone</label>
                <input className={inp} placeholder="+91 98765 43210" value={form.phone} onChange={set('phone')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Crop type</label>
                <select className={inp} value={form.crop_type} onChange={set('crop_type')}>
                  {CROP_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Location */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Village</label>
                <input className={inp} placeholder="Kadakola" value={form.village} onChange={set('village')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">District</label>
                <input className={inp} placeholder="Chikmagalur" value={form.district} onChange={set('district')} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">State</label>
                <select className={inp} value={form.state} onChange={set('state')}>
                  {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* GPS */}
            <div className="rounded-lg bg-blue-50 border border-blue-100 p-4 space-y-3">
              <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide">📍 GPS Coordinates *</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-blue-700 mb-1.5">Latitude</label>
                  <input className="w-full px-3.5 py-2.5 border border-blue-200 bg-white rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                    type="number" step="any" placeholder="13.3161" value={form.gps_latitude} onChange={set('gps_latitude')} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-blue-700 mb-1.5">Longitude</label>
                  <input className="w-full px-3.5 py-2.5 border border-blue-200 bg-white rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-400 focus:border-transparent outline-none"
                    type="number" step="any" placeholder="75.7720" value={form.gps_longitude} onChange={set('gps_longitude')} />
                </div>
              </div>
              <p className="text-xs text-blue-600">Open Google Maps → long press on farm → copy the numbers</p>
            </div>

            {/* Land */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Land area (hectares) *</label>
                <input className={inp} type="number" step="0.01" placeholder="2.5" value={form.land_area_hectares} onChange={set('land_area_hectares')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Certification</label>
                <input className={inp} placeholder="Rainforest Alliance" value={form.certification} onChange={set('certification')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Plot number</label>
                <input className={inp} placeholder="Plot-001" value={form.plot_number} onChange={set('plot_number')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Survey number</label>
                <input className={inp} placeholder="Survey-123" value={form.survey_number} onChange={set('survey_number')} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5">Notes</label>
                <textarea className={`${inp} resize-none`} rows={2} placeholder="Any additional details…" value={form.notes} onChange={set('notes')} />
              </div>
            </div>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <button type="button" onClick={() => router.push(`/shipments/${shipmentId}`)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50">
              {saving
                ? <><div className="animate-spin h-4 w-4 rounded-full border-2 border-white border-t-transparent" /> Adding…</>
                : 'Add farmer →'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
