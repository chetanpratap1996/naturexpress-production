'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Search, Users, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { ShipmentFarmer } from '@/types';

const SAT_COLORS: Record<string, string> = {
  compliant: 'bg-green-100 text-green-700',
  risk:      'bg-red-100 text-red-700',
  pending:   'bg-amber-100 text-amber-700',
  failed:    'bg-gray-100 text-gray-500',
};

const SAT_LABELS: Record<string, string> = {
  compliant: '✓ Compliant',
  risk:      '⚠ At risk',
  pending:   '◷ Pending',
  failed:    '✕ Failed',
};

export default function FarmersPage() {
  const router = useRouter();
  const { user, loading } = useApp();
  const [farmers, setFarmers] = useState<ShipmentFarmer[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setFetching(true); setError(null);
    const { data, error: e } = await supabase
      .from('shipment_farmers')
      .select('*')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });
    if (e) setError(e.message);
    else setFarmers(data ?? []);
    setFetching(false);
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  const filtered = farmers.filter(f => {
    const matchSearch = !search ||
      f.farmer_name.toLowerCase().includes(search.toLowerCase()) ||
      f.village?.toLowerCase().includes(search.toLowerCase()) ||
      f.district?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || f.satellite_status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total:     farmers.length,
    compliant: farmers.filter(f => f.satellite_status === 'compliant').length,
    risk:      farmers.filter(f => f.satellite_status === 'risk').length,
    pending:   farmers.filter(f => f.satellite_status === 'pending').length,
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700 text-sm">← Dashboard</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">All Farmers</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">

        {/* Stats */}
        {!fetching && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Total',     value: stats.total,     icon: <Users size={18} />,        color: 'bg-gray-100 text-gray-600' },
              { label: 'Compliant', value: stats.compliant, icon: <CheckCircle size={18} />,   color: 'bg-green-100 text-green-600' },
              { label: 'At risk',   value: stats.risk,      icon: <AlertCircle size={18} />,   color: 'bg-red-100 text-red-600' },
              { label: 'Pending',   value: stats.pending,   icon: <Clock size={18} />,         color: 'bg-amber-100 text-amber-600' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.color}`}>{s.icon}</div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Search + filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search farmers…" value={search} onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div className="flex bg-white border border-gray-200 rounded-lg p-1 gap-1">
            {['all', 'compliant', 'pending', 'risk', 'failed'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all ${
                  statusFilter === s ? 'bg-green-700 text-white' : 'text-gray-500 hover:text-gray-800'
                }`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error} — <button onClick={load} className="underline">Retry</button>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {fetching ? (
            <div className="p-5 space-y-3">
              {[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
            </div>
          ) : !filtered.length ? (
            <div className="py-14 text-center">
              <Users size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-700 mb-1">
                {search || statusFilter !== 'all' ? 'No results found' : 'No farmers yet'}
              </p>
              <p className="text-xs text-gray-400">
                {search ? `No farmers match "${search}"` : 'Upload farmers via a shipment to see them here'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {['Farmer', 'Location', 'GPS', 'Area (ha)', 'Crop', 'Status'].map(h => (
                        <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map(f => (
                      <tr key={f.id}
                        onClick={() => router.push(`/shipments/${f.shipment_id}`)}
                        className={`hover:bg-gray-50 cursor-pointer transition-colors ${f.deforestation_detected ? 'bg-red-50/30' : ''}`}>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-gray-900">{f.farmer_name}</p>
                          {f.phone && <p className="text-xs text-gray-400">{f.phone}</p>}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-gray-500">
                          {[f.village, f.district, f.state].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-gray-500">
                          {f.gps_verified
                            ? `${Number(f.gps_latitude).toFixed(4)}, ${Number(f.gps_longitude).toFixed(4)}`
                            : <span className="text-amber-500 not-italic">Not verified</span>}
                        </td>
                        <td className="px-5 py-3.5 text-gray-700">{f.land_area_hectares}</td>
                        <td className="px-5 py-3.5 text-gray-600">{f.crop_type}</td>
                        <td className="px-5 py-3.5">
                          {f.deforestation_detected ? (
                            <span className="px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">🌲 Deforested</span>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${SAT_COLORS[f.satellite_status] ?? SAT_COLORS.pending}`}>
                              {SAT_LABELS[f.satellite_status] ?? f.satellite_status}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}
              <div className="md:hidden divide-y divide-gray-100">
                {filtered.map(f => (
                  <button key={f.id} onClick={() => router.push(`/shipments/${f.shipment_id}`)}
                    className="w-full flex items-start justify-between px-4 py-4 hover:bg-gray-50 text-left">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{f.farmer_name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{[f.village, f.district].filter(Boolean).join(', ')} · {f.land_area_hectares} ha</p>
                      <span className={`mt-1.5 inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${SAT_COLORS[f.satellite_status] ?? SAT_COLORS.pending}`}>
                        {SAT_LABELS[f.satellite_status] ?? f.satellite_status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
                <p className="text-xs text-gray-400">
                  {filtered.length} of {farmers.length} farmer{farmers.length !== 1 ? 's' : ''}
                  {(search || statusFilter !== 'all') && ' (filtered)'}
                </p>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
