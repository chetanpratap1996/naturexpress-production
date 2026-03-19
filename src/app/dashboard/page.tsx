'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { Package, Users, FileText, TrendingUp, AlertCircle, CheckCircle, Clock, ArrowRight, Upload } from 'lucide-react';
import { Shipment } from '@/types';

interface DashboardStats {
  totalShipments: number;
  totalFarmers: number;
  compliantFarmers: number;
  pendingFarmers: number;
  riskFarmers: number;
  totalDDS: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, shipments, logout } = useApp();

  const [stats, setStats] = useState<DashboardStats>({
    totalShipments: 0, totalFarmers: 0, compliantFarmers: 0,
    pendingFarmers: 0, riskFarmers: 0, totalDDS: 0,
  });
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  useEffect(() => {
    if (user?.id) loadStats();
  }, [user?.id]);

  async function loadStats() {
    setStatsLoading(true);
    try {
      const { data: farmersData } = await supabase
        .from('shipment_farmers')
        .select('satellite_status')
        .eq('user_id', user!.id)
        .is('deleted_at', null);

      const { data: ddsData } = await supabase
        .from('dds_submissions')
        .select('id')
        .eq('user_id', user!.id)
        .is('deleted_at', null);

      const { data: shipmentsData } = await supabase
        .from('shipments')
        .select('*')
        .eq('user_id', user!.id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(5);

      const farmers = farmersData ?? [];
      setStats({
        totalShipments: shipments.length,
        totalFarmers: farmers.length,
        compliantFarmers: farmers.filter(f => f.satellite_status === 'compliant').length,
        pendingFarmers: farmers.filter(f => f.satellite_status === 'pending').length,
        riskFarmers: farmers.filter(f => f.satellite_status === 'risk').length,
        totalDDS: ddsData?.length ?? 0,
      });
      setRecentShipments((shipmentsData ?? []) as Shipment[]);
    } catch (e) {
      console.error('Failed to load dashboard stats:', e);
    } finally {
      setStatsLoading(false);
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );

  if (!user) return null;

  const compliancePct = stats.totalFarmers > 0
    ? Math.round((stats.compliantFarmers / stats.totalFarmers) * 100)
    : 0;

  const statusColor = (s: string) => ({
    draft: 'bg-gray-100 text-gray-600',
    processing: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    paid: 'bg-purple-100 text-purple-700',
  }[s] ?? 'bg-gray-100 text-gray-600');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌿</span>
            <div>
              <h1 className="text-base font-bold text-gray-900">NatureXpress EUDR</h1>
              <p className="text-xs text-gray-500">{user.companyName || 'Dashboard'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-full bg-green-50 border border-green-200 px-3 py-1 text-xs font-semibold text-green-700">
              {user.plan}
            </span>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* Welcome */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome back{user.companyName ? `, ${user.companyName}` : ''}
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">EUDR compliance overview</p>
        </div>

        {/* EUDR deadline warning */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-900">EUDR enforcement starts December 30, 2025</p>
            <p className="text-sm text-amber-700 mt-0.5">
              All coffee, cocoa, and soy shipments to the EU must have a verified Due Diligence Statement.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Shipments', value: stats.totalShipments, icon: <Package size={20} />, color: 'bg-blue-50 text-blue-600', onClick: () => router.push('/shipments/list') },
            { label: 'Farmers', value: stats.totalFarmers, icon: <Users size={20} />, color: 'bg-green-50 text-green-600', onClick: () => router.push('/shipments/list') },
            { label: 'DDS Filed', value: stats.totalDDS, icon: <FileText size={20} />, color: 'bg-purple-50 text-purple-600', onClick: () => router.push('/dds') },
            { label: 'Compliance', value: `${compliancePct}%`, icon: <TrendingUp size={20} />, color: 'bg-orange-50 text-orange-600', onClick: undefined },
          ].map(s => (
            <button
              key={s.label}
              onClick={s.onClick}
              className={`bg-white rounded-xl border border-gray-200 p-4 text-left hover:shadow-md transition-shadow ${s.onClick ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className={`inline-flex p-2 rounded-lg ${s.color} mb-3`}>{s.icon}</div>
              <p className="text-2xl font-bold text-gray-900">{statsLoading ? '—' : s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </button>
          ))}
        </div>

        {/* Compliance bar */}
        {stats.totalFarmers > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-900">Satellite verification status</h3>
              <span className="text-sm font-bold text-gray-900">{compliancePct}% compliant</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex">
              <div className="bg-green-500 h-full transition-all" style={{ width: `${(stats.compliantFarmers / stats.totalFarmers) * 100}%` }} />
              <div className="bg-red-400 h-full transition-all" style={{ width: `${(stats.riskFarmers / stats.totalFarmers) * 100}%` }} />
              <div className="bg-amber-300 h-full transition-all" style={{ width: `${(stats.pendingFarmers / stats.totalFarmers) * 100}%` }} />
            </div>
            <div className="flex items-center gap-5 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-500" /> {stats.compliantFarmers} compliant</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /> {stats.riskFarmers} at risk</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-300" /> {stats.pendingFarmers} pending</span>
            </div>
          </div>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            onClick={() => router.push('/shipments')}
            className="bg-green-700 hover:bg-green-800 text-white rounded-xl p-5 text-left transition-colors"
          >
            <Upload size={24} className="mb-3" />
            <p className="font-semibold">Upload farmers</p>
            <p className="text-sm text-green-200 mt-1">Bulk import via CSV with satellite check</p>
          </button>
          <button
            onClick={() => router.push('/shipments/list')}
            className="bg-white hover:shadow-md border border-gray-200 rounded-xl p-5 text-left transition-shadow"
          >
            <Package size={24} className="text-blue-600 mb-3" />
            <p className="font-semibold text-gray-900">View shipments</p>
            <p className="text-sm text-gray-500 mt-1">Track compliance across all shipments</p>
          </button>
          <button
            onClick={() => router.push('/dds')}
            className="bg-white hover:shadow-md border border-gray-200 rounded-xl p-5 text-left transition-shadow"
          >
            <FileText size={24} className="text-purple-600 mb-3" />
            <p className="font-semibold text-gray-900">Generate DDS</p>
            <p className="text-sm text-gray-500 mt-1">Create Due Diligence Statements for EU filing</p>
          </button>
        </div>

        {/* Recent shipments */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900">Recent shipments</h3>
            <button onClick={() => router.push('/shipments/list')} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
              View all <ArrowRight size={12} />
            </button>
          </div>

          {statsLoading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
            </div>
          ) : !recentShipments.length ? (
            <div className="py-12 text-center">
              <Package size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-semibold text-gray-700">No shipments yet</p>
              <p className="text-xs text-gray-400 mb-4">Upload your first batch of farmers to get started</p>
              <button
                onClick={() => router.push('/shipments')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-700 text-white rounded-lg text-sm font-semibold hover:bg-green-800"
              >
                <Upload size={14} /> Upload farmers
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentShipments.map(s => (
                <button
                  key={s.id}
                  onClick={() => router.push(`/shipments/${s.id}`)}
                  className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors text-left"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{s.shipment_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{s.destination_country} · {s.farmer_count} farmers</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor(s.status)}`}>
                      {s.status}
                    </span>
                    {s.compliance_score !== null && s.compliance_score !== undefined && (
                      <span className={`text-xs font-bold ${s.compliance_score >= 80 ? 'text-green-600' : 'text-red-500'}`}>
                        {s.compliance_score}%
                      </span>
                    )}
                    <ArrowRight size={14} className="text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
