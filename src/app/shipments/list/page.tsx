'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { 
  Package, 
  Calendar, 
  Users, 
  MapPin, 
  ArrowRight, 
  Plus,
  FileSpreadsheet,
  Download,
  TrendingUp,
  CheckCircle,
  Clock
} from 'lucide-react';
import { exportAllFarmersToExcel, ExportFarmer } from '@/lib/excelExportService';

export default function ShipmentListPage() {
  const router = useRouter();
  const { user, shipments } = useApp();
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      setLoading(false);
    }
  }, [user, router]);

  // ==================== EXPORT ALL FARMERS ====================
  const handleExportAllFarmers = async () => {
    if (!user) return;
    setExporting(true);

    try {
      const { data: farmersData, error } = await supabase
        .from('shipment_farmers')
        .select(`
          *,
          shipments (shipment_name)
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      if (!farmersData || farmersData.length === 0) {
        alert('No farmer data found. Please create a shipment first.');
        return;
      }

      const exportFarmers: ExportFarmer[] = farmersData.map(f => ({
        farmer_name: f.farmer_name,
        village: f.village || '',
        district: f.district || '',
        state: f.state || '',
        gps_latitude: f.gps_latitude,
        gps_longitude: f.gps_longitude,
        land_area_hectares: f.land_area_hectares,
        plot_number: f.plot_number,
        survey_number: f.survey_number,
        phone: f.phone,
        crop_type: f.crop_type,
        satellite_status: f.satellite_status,
        deforestation_detected: f.deforestation_detected,
        gps_verified: f.gps_verified,
        created_at: f.created_at,
        shipment_name: (f.shipments as any)?.shipment_name || '',
      }));

      exportAllFarmersToExcel(exportFarmers);
    } catch (error) {
      console.error('Error exporting farmers:', error);
      alert('Failed to export farmers. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  // ==================== HELPERS ====================
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'processing': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'draft': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPaymentColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800 border-green-200';
      case 'unpaid': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    }
  };

  // ==================== COMPUTED STATS ====================
  const totalFarmers = shipments.reduce((sum, s) => sum + s.farmer_count, 0);
  const totalLandArea = shipments.reduce((sum, s) => sum + s.total_land_area, 0);
  const completedShipments = shipments.filter(s => s.status === 'completed').length;
  const paidShipments = shipments.filter(s => s.payment_status === 'paid').length;
  const totalRevenue = shipments.reduce((sum, s) => sum + (s.amount_paid || 0), 0);

  // ==================== LOADING STATE ====================
  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-700 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading shipments...</p>
        </div>
      </div>
    );
  }

  // ==================== RENDER ====================
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo + Nav */}
          <div className="flex items-center gap-10">
            <img
              src="/images/naturexpress logo 200-60.png"
              alt="NatureXpress"
              className="h-12 w-auto"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const next = e.currentTarget.nextElementSibling as HTMLElement;
                if (next) next.classList.remove('hidden');
              }}
            />
            <span className="hidden text-2xl font-bold text-blue-700">
              NatureXpress
            </span>

            <nav className="hidden md:flex items-center gap-8">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-600 hover:text-blue-700 font-medium transition-colors"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push('/shipments/list')}
                className="text-blue-700 font-semibold border-b-2 border-blue-700 pb-1"
              >
                Shipments
              </button>
              <button
                onClick={() => router.push('/profile')}
                className="text-gray-600 hover:text-blue-700 font-medium transition-colors"
              >
                Profile
              </button>
              <button
                onClick={() => router.push('/settings')}
                className="text-gray-600 hover:text-blue-700 font-medium transition-colors"
              >
                Settings
              </button>
              <button
                onClick={() => router.push('/pricing')}
                className="text-gray-600 hover:text-blue-700 font-medium transition-colors"
              >
                Pricing
              </button>
            </nav>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportAllFarmers}
              disabled={exporting || shipments.length === 0}
              className="hidden md:flex items-center gap-2 px-4 py-2 border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet size={18} />
              {exporting ? 'Exporting...' : 'Export All Farmers'}
            </button>

            <button
              onClick={() => router.push('/shipments')}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-all shadow-lg"
            >
              <Plus size={18} />
              New Shipment
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Shipments</h1>
          <p className="text-gray-600">
            Manage all your EUDR compliance packages
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Package size={18} className="text-blue-600" />
              <span className="text-xs font-semibold text-gray-500">Total</span>
            </div>
            <div className="text-3xl font-bold text-gray-900">{shipments.length}</div>
            <div className="text-xs text-gray-500 mt-1">Shipments</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Users size={18} className="text-purple-600" />
              <span className="text-xs font-semibold text-gray-500">Farmers</span>
            </div>
            <div className="text-3xl font-bold text-gray-900">{totalFarmers}</div>
            <div className="text-xs text-gray-500 mt-1">Total verified</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <MapPin size={18} className="text-orange-600" />
              <span className="text-xs font-semibold text-gray-500">Land</span>
            </div>
            <div className="text-3xl font-bold text-gray-900">
              {totalLandArea.toFixed(0)}
            </div>
            <div className="text-xs text-gray-500 mt-1">Hectares</div>
          </div>

          <div className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={18} className="text-green-600" />
              <span className="text-xs font-semibold text-gray-500">Completed</span>
            </div>
            <div className="text-3xl font-bold text-green-600">
              {completedShipments}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              of {shipments.length}
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border-2 border-gray-100 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={18} className="text-green-600" />
              <span className="text-xs font-semibold text-gray-500">Revenue</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              ₹{(totalRevenue / 1000).toFixed(0)}K
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {paidShipments} paid
            </div>
          </div>
        </div>

        {/* Shipments List */}
        {shipments.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-gray-100 p-16 text-center shadow-sm">
            <div className="p-6 bg-gray-100 rounded-full inline-block mb-6">
              <Package className="text-gray-400" size={64} />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">
              No Shipments Yet
            </h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Create your first shipment by uploading farmer CSV data. 
              We'll handle the satellite verification automatically.
            </p>
            <button
              onClick={() => router.push('/shipments')}
              className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg"
            >
              <Plus size={22} />
              Create First Shipment
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {shipments.map((shipment) => (
              <div
                key={shipment.id}
                className="bg-white rounded-2xl border-2 border-gray-100 p-6 hover:border-blue-200 hover:shadow-md transition-all cursor-pointer group"
                onClick={() => router.push(`/shipments/${shipment.id}`)}
              >
                <div className="flex items-center justify-between">
                  {/* Left: Shipment Info */}
                  <div className="flex items-center gap-5 flex-1">
                    {/* Icon */}
                    <div className={`p-4 rounded-xl ${
                      shipment.payment_status === 'paid' 
                        ? 'bg-green-100' 
                        : 'bg-blue-100'
                    }`}>
                      <Package 
                        size={28} 
                        className={
                          shipment.payment_status === 'paid' 
                            ? 'text-green-700' 
                            : 'text-blue-700'
                        } 
                        strokeWidth={2} 
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1">
                      {/* Title + Badges */}
                      <div className="flex items-center gap-3 mb-3 flex-wrap">
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                          {shipment.shipment_name}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${getStatusColor(shipment.status)}`}>
                          {shipment.status}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${getPaymentColor(shipment.payment_status || 'unpaid')}`}>
                          {shipment.payment_status === 'paid' ? '✓ Paid' : 'Unpaid'}
                        </span>
                      </div>

                      {/* Meta Info */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Users size={15} className="text-gray-400" />
                          <span className="font-medium">{shipment.farmer_count} Farmers</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin size={15} className="text-gray-400" />
                          <span className="font-medium">{shipment.total_land_area.toFixed(1)} ha</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Package size={15} className="text-gray-400" />
                          <span className="font-medium">{shipment.product_type}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar size={15} className="text-gray-400" />
                          <span className="font-medium">
                            {new Date(shipment.created_at).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount + Arrow */}
                  <div className="flex items-center gap-4 ml-4">
                    {shipment.payment_status === 'paid' && shipment.amount_paid ? (
                      <div className="text-right hidden md:block">
                        <div className="text-lg font-bold text-green-600">
                          ₹{shipment.amount_paid.toLocaleString('en-IN')}
                        </div>
                        <div className="text-xs text-gray-500">Amount paid</div>
                      </div>
                    ) : (
                      <div className="text-right hidden md:block">
                        <div className="text-sm font-semibold text-yellow-600">
                          Payment pending
                        </div>
                        <div className="text-xs text-gray-500">₹23,599 due</div>
                      </div>
                    )}

                    <div className="p-3 bg-gray-100 group-hover:bg-blue-100 rounded-xl transition-colors">
                      <ArrowRight 
                        size={22} 
                        className="text-gray-500 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" 
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Export Section */}
        {shipments.length > 0 && (
          <div className="mt-8 bg-white rounded-2xl border-2 border-gray-100 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Export Data</h3>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={handleExportAllFarmers}
                disabled={exporting}
                className="flex items-center gap-2 px-6 py-3 border-2 border-blue-600 text-blue-600 rounded-xl hover:bg-blue-50 font-semibold transition-all disabled:opacity-50 shadow-sm"
              >
                <FileSpreadsheet size={20} />
                {exporting ? 'Exporting...' : 'Export All Farmers'}
              </button>

              <button
                onClick={() => router.push('/dashboard')}
                className="flex items-center gap-2 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition-all shadow-sm"
              >
                <TrendingUp size={20} />
                View Analytics
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-3">
              Export includes all farmer data across all shipments with compliance status
            </p>
          </div>
        )}
      </main>
    </div>
  );
}