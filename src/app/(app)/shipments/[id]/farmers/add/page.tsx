'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';

export default function AddFarmerToShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shipmentId } = use(params);
  const router = useRouter();
  const { user, loading } = useApp();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    farmer_name: '',
    village: '',
    district: '',
    state: 'Karnataka',
    gps_latitude: '',
    gps_longitude: '',
    land_area_hectares: '',
    survey_number: '',
    crop_type: 'Coffee',
  });

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    if (!form.farmer_name.trim()) { setError('Farmer name is required'); return; }
    const lat = parseFloat(form.gps_latitude);
    const lng = parseFloat(form.gps_longitude);
    const area = parseFloat(form.land_area_hectares);
    if (isNaN(lat) || lat < -90 || lat > 90 || isNaN(lng) || lng < -180 || lng > 180) {
      setError('Valid GPS latitude (-90..90) and longitude (-180..180) are required');
      return;
    }
    if (isNaN(area) || area <= 0) {
      setError('Land area (hectares) must be greater than 0');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const { data: inserted, error: insErr } = await supabase
        .from('shipment_farmers')
        .insert({
          shipment_id: shipmentId,
          user_id: user.id,
          farmer_name: form.farmer_name.trim(),
          village: form.village.trim() || null,
          district: form.district.trim() || null,
          state: form.state.trim() || null,
          gps_latitude: lat,
          gps_longitude: lng,
          land_area_hectares: area,
          survey_number: form.survey_number.trim() || null,
          crop_type: form.crop_type,
          satellite_status: 'pending',
          deforestation_detected: false,
        })
        .select('id')
        .single();

      if (insErr) throw insErr;

      // Recalculate shipment farmer_count and total_land_area
      const { data: allPlots } = await supabase
        .from('shipment_farmers')
        .select('land_area_hectares')
        .eq('shipment_id', shipmentId)
        .is('deleted_at', null);

      const count = allPlots?.length ?? 1;
      const totalArea = (allPlots ?? []).reduce((s, p) => s + Number(p.land_area_hectares || 0), 0);

      await supabase
        .from('shipments')
        .update({ farmer_count: count, total_land_area: totalArea, updated_at: new Date().toISOString() })
        .eq('id', shipmentId)
        .eq('user_id', user.id);

      // Fire-and-forget behind-the-scenes satellite check, re-scoring & DDS auto-draft
      if (inserted?.id) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (!session?.access_token) return;
          fetch('/api/satellite/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ farmerIds: [inserted.id] }),
          }).catch(() => {});
        });
      }

      router.push(`/shipments/${shipmentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add farm plot');
    } finally {
      setSaving(false);
    }
  }

  const inp: React.CSSProperties = {
    width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 13, color: '#0f172a', background: '#fff', outline: 'none', boxSizing: 'border-box',
  };
  const lbl: React.CSSProperties = {
    display: 'block', fontSize: 11, fontWeight: 700, color: '#475569',
    textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6,
  };

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f7f4', padding: '28px 24px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>Add Farm Plot to Shipment</h1>
            <p style={{ fontSize: 12, color: '#64748b', margin: '4px 0 0' }}>
              Register a farm plot with EUDR GPS coordinates; plots &gt;4 ha can have a polygon drawn after saving.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push(`/shipments/${shipmentId}`)}
            style={{ padding: '8px 14px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
          >
            ← Back
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, color: '#b91c1c', fontSize: 13 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={lbl}>Farmer / Estate Name *</label>
            <input style={inp} value={form.farmer_name} onChange={e => setForm(p => ({ ...p, farmer_name: e.target.value }))} placeholder="e.g. Rajesh Kumar" required />
          </div>
          <div>
            <label style={lbl}>Village</label>
            <input style={inp} value={form.village} onChange={e => setForm(p => ({ ...p, village: e.target.value }))} placeholder="Siddapur" />
          </div>
          <div>
            <label style={lbl}>District</label>
            <input style={inp} value={form.district} onChange={e => setForm(p => ({ ...p, district: e.target.value }))} placeholder="Kodagu" />
          </div>
          <div>
            <label style={lbl}>Latitude *</label>
            <input style={inp} type="number" step="any" value={form.gps_latitude} onChange={e => setForm(p => ({ ...p, gps_latitude: e.target.value }))} placeholder="12.4244" required />
          </div>
          <div>
            <label style={lbl}>Longitude *</label>
            <input style={inp} type="number" step="any" value={form.gps_longitude} onChange={e => setForm(p => ({ ...p, gps_longitude: e.target.value }))} placeholder="75.7382" required />
          </div>
          <div>
            <label style={lbl}>Land Area (ha) *</label>
            <input style={inp} type="number" step="0.01" min="0.01" value={form.land_area_hectares} onChange={e => setForm(p => ({ ...p, land_area_hectares: e.target.value }))} placeholder="2.5" required />
          </div>
          <div>
            <label style={lbl}>Survey / Plot No.</label>
            <input style={inp} value={form.survey_number} onChange={e => setForm(p => ({ ...p, survey_number: e.target.value }))} placeholder="SY-104/2" />
          </div>

          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <button
              type="button"
              onClick={() => router.push(`/shipments/import?shipment=${shipmentId}`)}
              style={{ padding: '10px 16px', border: '1px solid #cbd5e1', borderRadius: 10, background: '#fff', fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer' }}
            >
              Bulk Import CSV/GeoJSON Instead
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ padding: '10px 20px', border: 'none', borderRadius: 10, background: '#0f4c3a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: saving ? 'wait' : 'pointer' }}
            >
              {saving ? 'Saving…' : 'Save Farm Plot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
