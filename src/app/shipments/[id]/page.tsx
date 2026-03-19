'use client';

import { use, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Users, MapPin, CheckCircle, AlertCircle, Clock, Upload } from 'lucide-react';
import { Shipment, ShipmentFarmer } from '@/types';

const SAT_CFG: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  compliant: { label: 'Compliant', className: 'bg-green-100 text-green-700', icon: <CheckCircle size={13} /> },
  risk:      { label: 'At risk',   className: 'bg-red-100 text-red-700',   icon: <AlertCircle size={13} /> },
  pending:   { label: 'Pending',   className: 'bg-amber-100 text-amber-700', icon: <Clock size={13} /> },
  failed:    { label: 'Failed',    className: 'bg-gray-100 text-gray-600', icon: <AlertCircle size={13} /> },
};

export default function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading, getShipment, getShipmentFarmers } = useApp();

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [farmers, setFarmers] = useState<ShipmentFarmer[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningCheck, setRunningCheck] = useState<string | null>(null);
  const [runningAll, setRunningAll] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true); setError(null);
    try {
      const [s, f] = await Promise.all([getShipment(id), getShipmentFarmers(id)]);
      if (!s) { setError('Shipment not found'); return; }
      setShipment(s);
      setFarmers(f);
    } catch {
      setError('Failed to load shipment');
    } finally {
      setFetching(false);
    }
  }, [user?.id, id]);

  useEffect(() => { load(); }, [load]);

  async function runSatelliteCheck(farmerId: string) {
    if (!user?.id) return;
    setRunningCheck(farmerId);
    try {
      const { data } = await supabase.rpc('trigger_satellite_check', {
        p_farmer_id: farmerId,
        p_user_id: user.id,
      });
      if (data?.status) {
        setFarmers(prev => prev.map(f =>
          f.id === farmerId
            ? { ...f, satellite_status: data.status, deforestation_detected: data.deforestation_detected, gps_verified: true }
            : f
        ));
      }
    } catch (e) {
      console.error('Satellite check failed:', e);
    } finally {
      setRunningCheck(null);
    }
  }

  async function runAllChecks() {
    if (!user?.id) return;
    setRunningAll(true);
    const pending = farmers.filter(f => f.satellite_status === 'pending');
    for (const f of pending) {
      await runSatelliteCheck(f.id);
    }
    setRunningAll(false);
  }

  if (loading || fetching) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );

  if (error || !shipment) return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
        {error ?? 'Not found'} — <button onClick={() => router.push('/shipments/list')} className="underline">Back to list</button>
      </div>
    </div>
  );

  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const risk = farmers.filter(f => f.satellite_status === 'risk').length;
  const pending = farmers.filter(f => f.satellite_status === 'pending').length;
  const pct = farmers.length > 0 ? Math.round((compliant / farmers.length) * 100) : 0;

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-600', processing: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700', paid: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/shipments/list')} className="text-gray-500 hover:text-gray-700">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-base font-bold text-gray-900">{shipment.shipment_name}</h1>
              <p className="text-xs text-gray-500">{shipment.destination_country} · {shipment.product_type}</p>
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor[shipment.status] ?? statusColor.draft}`}>
              {shipment.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {pending > 0 && (
              <button
                onClick={runAllChecks}
                disabled={runningAll}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {runningAll
                  ? <><span className="animate-spin h-3 w-3 rounded-full border-2 border-white border-t-transparent" /> Running…</>
                  : <>🛰 Run {pending} check{pending !== 1 ? 's' : ''}</>}
              </button>
            )}
            <button
              onClick={() => router.push('/shipments')}
              className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              <Upload size={13} /> Add farmers
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total farmers', value: farmers.length, icon: <Users size={18} />, color: 'text-blue-600 bg-blue-50' },
            { label: 'Compliant', value: compliant, icon: <CheckCircle size={18} />, color: 'text-green-600 bg-green-50' },
            { label: 'At risk', value: risk, icon: <AlertCircle size={18} />, color: 'text-red-600 bg-red-50' },
            { label: 'Pending check', value: pending, icon: <Clock size={18} />, color: 'text-amber-600 bg-amber-50' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.color}`}>{s.icon}</div>
              <div>
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Compliance bar */}
        {farmers.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Compliance score</span>
              <span className={`text-sm font-bold ${pct >= 80 ? 'text-green-600' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>{pct}%</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden flex">
              <div className="bg-green-500 h-full" style={{ width: `${(compliant / farmers.length) * 100}%` }} />
              <div className="bg-red-400 h-full" style={{ width: `${(risk / farmers.length) * 100}%` }} />
              <div className="bg-amber-300 h-full" style={{ width: `${(pending / farmers.length) * 100}%` }} />
            </div>
          </div>
        )}

        {/* Farmers table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Farmers ({farmers.length})</h2>
          </div>

          {!farmers.length ? (
            <div className="py-12 text-center">
              <Users size={36} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm text-gray-500 mb-4">No farmers added yet</p>
              <button onClick={() => router.push('/shipments')} className="inline-flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800">
                <Upload size={14} /> Upload farmers
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Farmer', 'Location', 'GPS', 'Area (ha)', 'Satellite', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {farmers.map(f => {
                    const cfg = SAT_CFG[f.satellite_status] ?? SAT_CFG.pending;
                    return (
                      <tr key={f.id} className={`hover:bg-gray-50 transition-colors ${f.deforestation_detected ? 'bg-red-50/30' : ''}`}>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-gray-900">{f.farmer_name}</p>
                          {f.crop_type && <p className="text-xs text-gray-400">{f.crop_type}</p>}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-gray-500">
                          {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-gray-500">
                          {f.gps_verified
                            ? `${Number(f.gps_latitude).toFixed(4)}, ${Number(f.gps_longitude).toFixed(4)}`
                            : <span className="text-amber-500">Not verified</span>}
                        </td>
                        <td className="px-4 py-3.5 text-gray-700">{f.land_area_hectares}</td>
                        <td className="px-4 py-3.5">
                          {f.deforestation_detected ? (
                            <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 w-fit">
                              <AlertCircle size={11} /> Deforested
                            </span>
                          ) : (
                            <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold w-fit ${cfg.className}`}>
                              {cfg.icon} {cfg.label}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {f.satellite_status === 'pending' && (
                            <button
                              onClick={() => runSatelliteCheck(f.id)}
                              disabled={runningCheck === f.id || runningAll}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 ml-auto"
                            >
                              {runningCheck === f.id
                                ? <><span className="animate-spin h-3 w-3 rounded-full border border-blue-500 border-t-transparent" /> Checking…</>
                                : '🛰 Check'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Shipment info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Shipment info</h2>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3">
            {[
              { label: 'Product', value: shipment.product_type },
              { label: 'Destination', value: shipment.destination_country },
              { label: 'Total land area', value: `${shipment.total_land_area} ha` },
              { label: 'Payment', value: shipment.payment_status },
              { label: 'Created', value: new Date(shipment.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
            ].map(row => (
              <div key={row.label}>
                <dt className="text-gray-400 text-xs">{row.label}</dt>
                <dd className="font-medium text-gray-900 mt-0.5 capitalize">{row.value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>

      </main>
    </div>
  );
}
