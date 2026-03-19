'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Plus, Upload, Search, ChevronRight, AlertCircle, CheckCircle, Clock, Package } from 'lucide-react';

interface Shipment {
  id: string;
  shipment_name: string;
  product_type: string;
  destination_country: string;
  status: string;
  payment_status: string;
  farmer_count: number;
  compliance_score: number | null;
  risk_level: string | null;
  created_at: string;
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { label: string; className: string }> = {
    draft:      { label: 'Draft',      className: 'bg-gray-100 text-gray-600' },
    processing: { label: 'Processing', className: 'bg-blue-100 text-blue-700' },
    completed:  { label: 'Completed',  className: 'bg-green-100 text-green-700' },
    rejected:   { label: 'Rejected',   className: 'bg-red-100 text-red-700' },
  };
  const c = cfg[status] ?? cfg.draft;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${c.className}`}>
      {c.label}
    </span>
  );
}

function ComplianceBar({ score }: { score: number | null }) {
  if (score === null) return <span className="text-xs text-gray-400">Pending</span>;
  const color = score >= 80 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-semibold text-gray-700 w-8 text-right">{score}%</span>
    </div>
  );
}

export default function ShipmentsListPage() {
  const router = useRouter();
  const { user } = useApp();

  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!user) {
      router.push('/');
      return;
    }
    loadShipments();
  }, [user]);

  async function loadShipments() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: e } = await supabase
        .from('shipments')
        .select('id, shipment_name, product_type, destination_country, status, payment_status, farmer_count, compliance_score, risk_level, created_at')
        .eq('user_id', user!.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (e) throw e;
      setShipments(data ?? []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load shipments');
    } finally {
      setLoading(false);
    }
  }

  if (!user) return null;

  const filtered = shipments.filter(s => {
    const matchSearch = !search ||
      s.shipment_name.toLowerCase().includes(search.toLowerCase()) ||
      s.destination_country.toLowerCase().includes(search.toLowerCase()) ||
      s.product_type.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: shipments.length,
    completed: shipments.filter(s => s.status === 'completed').length,
    processing: shipments.filter(s => s.status === 'processing').length,
    draft: shipments.filter(s => s.status === 'draft').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/dashboard')}
              className="text-gray-500 hover:text-gray-700 text-sm"
            >
              ← Dashboard
            </button>
            <span className="text-gray-300">/</span>
            <h1 className="text-lg font-bold text-gray-900">Shipments</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/shipments')}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Upload size={16} />
              Bulk Upload
            </button>
            <button
              onClick={() => router.push('/shipments/new')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
            >
              <Plus size={16} />
              New Shipment
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total', value: stats.total, icon: <Package size={18} />, color: 'text-gray-700 bg-gray-100' },
            { label: 'Completed', value: stats.completed, icon: <CheckCircle size={18} />, color: 'text-green-700 bg-green-100' },
            { label: 'Processing', value: stats.processing, icon: <Clock size={18} />, color: 'text-blue-700 bg-blue-100' },
            { label: 'Draft', value: stats.draft, icon: <AlertCircle size={18} />, color: 'text-gray-500 bg-gray-100' },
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

        {/* Search + Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search shipments…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex bg-white border border-gray-200 rounded-lg p-1 gap-1">
            {['all', 'draft', 'processing', 'completed'].map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all ${
                  statusFilter === s ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-red-700">{error}</p>
              <button onClick={loadShipments} className="text-xs text-red-600 underline mt-1">Retry</button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : !filtered.length ? (
            <div className="py-16 text-center">
              <Package size={48} className="mx-auto text-gray-300 mb-4" />
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                {search || statusFilter !== 'all' ? 'No shipments found' : 'No shipments yet'}
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {search ? `No results for "${search}"` : 'Create your first shipment to get started with EUDR compliance'}
              </p>
              {!search && statusFilter === 'all' && (
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => router.push('/shipments')}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    <Upload size={16} />
                    Bulk Upload CSV
                  </button>
                  <button
                    onClick={() => router.push('/shipments/new')}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
                  >
                    <Plus size={16} />
                    New Shipment
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Shipment</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Destination</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Farmers</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide w-36">Compliance</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map(s => (
                      <tr
                        key={s.id}
                        onClick={() => router.push(`/shipments/${s.id}`)}
                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900 text-sm">{s.shipment_name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{s.product_type}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-700">{s.destination_country}</td>
                        <td className="px-4 py-4 text-center text-sm font-medium text-gray-900">{s.farmer_count}</td>
                        <td className="px-4 py-4 w-36">
                          <ComplianceBar score={s.compliance_score} />
                        </td>
                        <td className="px-4 py-4 text-center">
                          <StatusBadge status={s.status} />
                        </td>
                        <td className="px-5 py-4 text-right text-xs text-gray-400">
                          {new Date(s.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <ChevronRight size={16} className="text-gray-400 ml-auto" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-gray-100 bg-gray-50">
                <p className="text-xs text-gray-400">
                  {filtered.length} of {shipments.length} shipment{shipments.length !== 1 ? 's' : ''}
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
