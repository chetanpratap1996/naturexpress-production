'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { supabase } from '@/lib/supabase';
import { 
  Package, 
  Users, 
  DollarSign, 
  CheckCircle, 
  Download,
  FileSpreadsheet,
  Upload,
  Satellite,
  Globe,
  ArrowRight,
  TrendingUp,
  Clock,
  MapPin,
  FileText,
  ChevronRight,
  RefreshCw,
  Menu,
  X,
  Target,
  BarChart3,
  PieChart as PieChartIcon,
  AlertTriangle
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';

interface DashboardStats {
  // Core metrics
  totalShipments: number;
  totalFarmers: number;
  totalRevenue: number;
  totalLandArea: number;
  paidShipments: number;
  unpaidShipments: number;
  compliantFarmers: number;
  riskFarmers: number;
  pendingFarmers: number;

  // NEW: Missing stats
  revenueThisMonth: number;
  revenueLastMonth: number;
  averageOrderValue: number;
  paymentSuccessRate: number;
  averageFarmersPerShipment: number;
  revenueGrowth: number;
}

interface RevenueByMonth {
  month: string;
  revenue: number;
  shipments: number;
}

// Custom Tooltip for Charts
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border-2 border-blue-200 rounded-xl p-3 shadow-lg">
        <p className="text-sm font-bold text-gray-900 mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.name.includes('Revenue') 
              ? `₹${entry.value.toLocaleString('en-IN')}` 
              : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useApp();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeChart, setActiveChart] = useState<'revenue' | 'shipments' | 'compliance'>('revenue');

  const [stats, setStats] = useState<DashboardStats>({
    totalShipments: 0,
    totalFarmers: 0,
    totalRevenue: 0,
    totalLandArea: 0,
    paidShipments: 0,
    unpaidShipments: 0,
    compliantFarmers: 0,
    riskFarmers: 0,
    pendingFarmers: 0,
    revenueThisMonth: 0,
    revenueLastMonth: 0,
    averageOrderValue: 0,
    paymentSuccessRate: 0,
    averageFarmersPerShipment: 0,
    revenueGrowth: 0,
  });

  const [revenueData, setRevenueData] = useState<RevenueByMonth[]>([]);
  const [recentShipments, setRecentShipments] = useState<any[]>([]);
  const [allShipments, setAllShipments] = useState<any[]>([]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.push('/');
      return;
    }
    loadDashboardData();
  }, [user, authLoading, router]);

  const loadDashboardData = async (isRefresh = false) => {
    if (!user) return;
    if (isRefresh) setRefreshing(true);

    try {
      const { data: shipmentsData, error: shipmentsError } = await supabase
        .from('shipments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (shipmentsError) throw shipmentsError;

      const { data: farmersData, error: farmersError } = await supabase
        .from('shipment_farmers')
        .select('satellite_status')
        .eq('user_id', user.id);

      if (farmersError) throw farmersError;

      setAllShipments(shipmentsData || []);
      setRecentShipments(shipmentsData?.slice(0, 5) || []);

      // ============ CALCULATE ALL STATS ============

      const totalRevenue = shipmentsData?.reduce((sum, s) => sum + (s.amount_paid || 0), 0) || 0;
      const totalFarmers = shipmentsData?.reduce((sum, s) => sum + s.farmer_count, 0) || 0;
      const totalLandArea = shipmentsData?.reduce((sum, s) => sum + s.total_land_area, 0) || 0;
      const paidShipments = shipmentsData?.filter(s => s.payment_status === 'paid').length || 0;
      const unpaidShipments = shipmentsData?.filter(s => s.payment_status !== 'paid').length || 0;
      
      const compliantFarmers = farmersData?.filter(f => f.satellite_status === 'compliant').length || 0;
      const riskFarmers = farmersData?.filter(f => f.satellite_status === 'risk').length || 0;
      const pendingFarmers = farmersData?.filter(f => f.satellite_status === 'pending').length || 0;

      // ✅ NEW: Revenue this month
      const now = new Date();
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

      const revenueThisMonth = shipmentsData
        ?.filter(s => s.completed_at && new Date(s.completed_at) >= thisMonthStart)
        .reduce((sum, s) => sum + (s.amount_paid || 0), 0) || 0;

      const revenueLastMonth = shipmentsData
        ?.filter(s => s.completed_at && 
          new Date(s.completed_at) >= lastMonthStart && 
          new Date(s.completed_at) <= lastMonthEnd)
        .reduce((sum, s) => sum + (s.amount_paid || 0), 0) || 0;

      // ✅ NEW: Revenue growth percentage
      const revenueGrowth = revenueLastMonth > 0 
        ? (((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100) 
        : revenueThisMonth > 0 ? 100 : 0;

      // ✅ NEW: Average order value
      const averageOrderValue = paidShipments > 0 
        ? Math.round(totalRevenue / paidShipments) 
        : 0;

      // ✅ NEW: Payment success rate
      const totalShipments = shipmentsData?.length || 0;
      const paymentSuccessRate = totalShipments > 0 
        ? Math.round((paidShipments / totalShipments) * 100) 
        : 0;

      // ✅ NEW: Average farmers per shipment
      const averageFarmersPerShipment = totalShipments > 0 
        ? Math.round(totalFarmers / totalShipments) 
        : 0;

      setStats({
        totalShipments,
        totalFarmers,
        totalRevenue,
        totalLandArea,
        paidShipments,
        unpaidShipments,
        compliantFarmers,
        riskFarmers,
        pendingFarmers,
        revenueThisMonth,
        revenueLastMonth,
        averageOrderValue,
        paymentSuccessRate,
        averageFarmersPerShipment,
        revenueGrowth,
      });

      const monthlyRevenue = calculateMonthlyRevenue(shipmentsData || []);
      setRevenueData(monthlyRevenue);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateMonthlyRevenue = (shipments: any[]): RevenueByMonth[] => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyData: RevenueByMonth[] = [];
    
    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      const year = currentMonth - i < 0 ? currentYear - 1 : currentYear;
      const monthName = months[monthIndex];
      
      const monthShipments = shipments.filter(s => {
        if (!s.completed_at) return false;
        const d = new Date(s.completed_at);
        return d.getMonth() === monthIndex && d.getFullYear() === year;
      });
      
      const revenue = monthShipments.reduce((sum, s) => sum + (s.amount_paid || 0), 0);
      
      monthlyData.push({
        month: monthName,
        revenue,
        shipments: monthShipments.length,
      });
    }
    
    return monthlyData;
  };

  const handleExportToExcel = () => {
    if (allShipments.length === 0) {
      alert('No data to export');
      return;
    }

    // Sheet 1: Shipments
    const shipmentsExport = allShipments.map((s, i) => ({
      'Sr. No.': i + 1,
      'Shipment Name': s.shipment_name,
      'Product': s.product_type,
      'Destination': s.destination_country,
      'Farmers': s.farmer_count,
      'Land Area (ha)': s.total_land_area?.toFixed(2) || '0',
      'Status': s.status?.toUpperCase() || 'DRAFT',
      'Payment Status': s.payment_status?.toUpperCase() || 'UNPAID',
      'Amount Paid (₹)': s.amount_paid || 0,
      'Created Date': new Date(s.created_at).toLocaleDateString('en-IN'),
      'Completed Date': s.completed_at ? new Date(s.completed_at).toLocaleDateString('en-IN') : 'N/A',
    }));

    // Sheet 2: Summary Analytics
    const summaryExport = [
      { 'Metric': 'Total Shipments', 'Value': stats.totalShipments },
      { 'Metric': 'Paid Shipments', 'Value': stats.paidShipments },
      { 'Metric': 'Unpaid Shipments', 'Value': stats.unpaidShipments },
      { 'Metric': 'Payment Success Rate (%)', 'Value': stats.paymentSuccessRate },
      { 'Metric': 'Total Revenue (₹)', 'Value': stats.totalRevenue },
      { 'Metric': 'Revenue This Month (₹)', 'Value': stats.revenueThisMonth },
      { 'Metric': 'Revenue Last Month (₹)', 'Value': stats.revenueLastMonth },
      { 'Metric': 'Revenue Growth (%)', 'Value': stats.revenueGrowth.toFixed(1) },
      { 'Metric': 'Average Order Value (₹)', 'Value': stats.averageOrderValue },
      { 'Metric': 'Total Farmers', 'Value': stats.totalFarmers },
      { 'Metric': 'Avg Farmers Per Shipment', 'Value': stats.averageFarmersPerShipment },
      { 'Metric': 'Total Land Area (ha)', 'Value': stats.totalLandArea.toFixed(2) },
      { 'Metric': 'Compliant Farmers', 'Value': stats.compliantFarmers },
      { 'Metric': 'Risk Farmers', 'Value': stats.riskFarmers },
      { 'Metric': 'Pending Farmers', 'Value': stats.pendingFarmers },
    ];

    // Sheet 3: Monthly Revenue
    const monthlyExport = revenueData.map(m => ({
      'Month': m.month,
      'Revenue (₹)': m.revenue,
      'Shipments': m.shipments,
    }));

    const wb = XLSX.utils.book_new();

    const ws1 = XLSX.utils.json_to_sheet(shipmentsExport);
    ws1['!cols'] = [
      { wch: 8 }, { wch: 30 }, { wch: 15 }, { wch: 15 },
      { wch: 10 }, { wch: 15 }, { wch: 12 }, { wch: 15 },
      { wch: 15 }, { wch: 15 }, { wch: 15 },
    ];
    XLSX.utils.book_append_sheet(wb, ws1, 'Shipments');

    const ws2 = XLSX.utils.json_to_sheet(summaryExport);
    ws2['!cols'] = [{ wch: 30 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Analytics Summary');

    const ws3 = XLSX.utils.json_to_sheet(monthlyExport);
    ws3['!cols'] = [{ wch: 10 }, { wch: 15 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Monthly Revenue');

    XLSX.writeFile(wb, `NatureXpress_Analytics_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleLogout = () => {
    localStorage.removeItem('nx_user');
    router.push('/');
  };

  // Show spinner while AppContext is restoring session from localStorage.
  // This prevents the mobile blink — we never render dashboard OR redirect
  // until we actually know the auth state.
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-700 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // useEffect will redirect — avoid rendering anything
  }

  const complianceRate = stats.totalFarmers > 0 
    ? ((stats.compliantFarmers / stats.totalFarmers) * 100).toFixed(1) 
    : '0';

  // Compliance pie chart data
  const complianceChartData = [
    { name: 'Compliant', value: stats.compliantFarmers, color: '#16a34a' },
    { name: 'Risk', value: stats.riskFarmers, color: '#dc2626' },
    { name: 'Pending', value: stats.pendingFarmers, color: '#d97706' },
  ].filter(item => item.value > 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER */}
      <header className="bg-white border-b-2 border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-20">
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
              <span className="hidden text-2xl font-bold text-blue-700">NatureXpress</span>

              <nav className="hidden lg:flex items-center gap-8">
                {[
                  { label: 'Dashboard', path: '/dashboard', active: true },
                  { label: 'Shipments', path: '/shipments/list', active: false },
                  { label: 'Profile', path: '/profile', active: false },
                  { label: 'Settings', path: '/settings', active: false },
                  { label: 'Pricing', path: '/pricing', active: false },
                ].map(nav => (
                  <button
                    key={nav.path}
                    onClick={() => router.push(nav.path)}
                    className={`font-medium transition-colors pb-1 ${
                      nav.active 
                        ? 'text-blue-700 border-b-2 border-blue-700' 
                        : 'text-gray-600 hover:text-blue-700'
                    }`}
                  >
                    {nav.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => loadDashboardData(true)}
                disabled={refreshing}
                className="hidden md:flex items-center gap-2 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw size={18} className={`text-gray-700 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="text-sm font-medium text-gray-700">
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </span>
              </button>

              <div className="hidden md:block h-8 w-px bg-gray-300"></div>

              <div className="hidden md:flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-bold text-gray-900">{user.companyName}</div>
                  <div className="text-xs text-gray-500">{user.email}</div>
                </div>
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {user.companyName.charAt(0).toUpperCase()}
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="hidden md:block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors"
              >
                Logout
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
              >
                {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden py-4 border-t border-gray-200">
              <nav className="flex flex-col gap-2">
                {[
                  { label: 'Dashboard', path: '/dashboard' },
                  { label: 'Shipments', path: '/shipments/list' },
                  { label: 'Profile', path: '/profile' },
                  { label: 'Settings', path: '/settings' },
                  { label: 'Pricing', path: '/pricing' },
                ].map(nav => (
                  <button
                    key={nav.path}
                    onClick={() => { router.push(nav.path); setMobileMenuOpen(false); }}
                    className="text-left px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-lg font-medium"
                  >
                    {nav.label}
                  </button>
                ))}
                <div className="border-t border-gray-200 my-2 pt-2 px-4">
                  <div className="text-sm font-bold text-gray-900">{user.companyName}</div>
                  <div className="text-xs text-gray-500">{user.email}</div>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg font-medium"
                >
                  Logout
                </button>
              </nav>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* HERO */}
        <div className="mb-10">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {user.companyName}
          </h1>
          <p className="text-lg text-gray-500">
            Your EUDR compliance command center
          </p>
        </div>

        {/* ============ PRIMARY KPI CARDS ============ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {/* Total Revenue */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100 hover:border-blue-200 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <DollarSign size={26} className="text-green-700" strokeWidth={2.5} />
              </div>
              <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                stats.revenueGrowth >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <TrendingUp size={12} />
                {stats.revenueGrowth >= 0 ? '+' : ''}{stats.revenueGrowth.toFixed(0)}%
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              ₹{stats.totalRevenue.toLocaleString('en-IN')}
            </div>
            <div className="text-sm font-semibold text-gray-500 mb-3">Total Revenue</div>
            <div className="pt-3 border-t border-gray-100">
              <div className="text-xs text-gray-500">This month</div>
              <div className="text-sm font-bold text-green-600">
                ₹{stats.revenueThisMonth.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Compliance Rate */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100 hover:border-blue-200 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-xl">
                <CheckCircle size={26} className="text-blue-700" strokeWidth={2.5} />
              </div>
              <div className={`text-xs font-bold px-2 py-1 rounded-full ${
                parseFloat(complianceRate) >= 80 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-yellow-100 text-yellow-700'
              }`}>
                {parseFloat(complianceRate) >= 80 ? 'Excellent' : 'Moderate'}
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {complianceRate}%
            </div>
            <div className="text-sm font-semibold text-gray-500 mb-3">Compliance Rate</div>
            <div className="pt-3 border-t border-gray-100">
              <div className="text-xs text-gray-500">Farmers verified</div>
              <div className="text-sm font-bold text-blue-600">
                {stats.compliantFarmers} of {stats.totalFarmers}
              </div>
            </div>
          </div>

          {/* Total Shipments */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100 hover:border-blue-200 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 rounded-xl">
                <Package size={26} className="text-purple-700" strokeWidth={2.5} />
              </div>
              <div className="text-xs font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                {stats.paymentSuccessRate}% paid
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {stats.totalShipments}
            </div>
            <div className="text-sm font-semibold text-gray-500 mb-3">Total Shipments</div>
            <div className="pt-3 border-t border-gray-100">
              <div className="text-xs text-gray-500">Avg farmers/shipment</div>
              <div className="text-sm font-bold text-purple-600">
                {stats.averageFarmersPerShipment} farmers
              </div>
            </div>
          </div>

          {/* Average Order Value */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100 hover:border-blue-200 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-orange-100 rounded-xl">
                <Target size={26} className="text-orange-700" strokeWidth={2.5} />
              </div>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-1">
              ₹{stats.averageOrderValue.toLocaleString('en-IN')}
            </div>
            <div className="text-sm font-semibold text-gray-500 mb-3">Avg Order Value</div>
            <div className="pt-3 border-t border-gray-100">
              <div className="text-xs text-gray-500">Land area verified</div>
              <div className="text-sm font-bold text-orange-600">
                {stats.totalLandArea.toFixed(0)} hectares
              </div>
            </div>
          </div>
        </div>

        {/* ============ SECONDARY STATS ROW ============ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">Revenue This Month</div>
            <div className="text-xl font-bold text-gray-900">
              ₹{stats.revenueThisMonth.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">Payment Success Rate</div>
            <div className="text-xl font-bold text-gray-900">
              {stats.paymentSuccessRate}%
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">Avg Farmers/Shipment</div>
            <div className="text-xl font-bold text-gray-900">
              {stats.averageFarmersPerShipment}
            </div>
          </div>
          <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">Revenue Growth</div>
            <div className={`text-xl font-bold ${
              stats.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stats.revenueGrowth >= 0 ? '+' : ''}{stats.revenueGrowth.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* ============ QUICK ACTIONS ============ */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <button
              onClick={() => router.push('/shipments')}
              className="group bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
            >
              <Upload size={40} strokeWidth={2} className="mb-4" />
              <h3 className="text-xl font-bold mb-2">Upload Farmers</h3>
              <p className="text-blue-100 text-sm mb-4 leading-relaxed">
                Bulk CSV upload with auto satellite verification
              </p>
              <div className="flex items-center text-sm font-semibold">
                Create Shipment
                <ArrowRight size={18} className="ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => router.push('/shipments/list')}
              className="group bg-white hover:bg-gray-50 p-8 rounded-2xl shadow-sm border-2 border-gray-200 hover:border-purple-300 hover:shadow-md transition-all"
            >
              <div className="p-3 bg-purple-100 rounded-xl inline-block mb-4">
                <Satellite size={32} className="text-purple-700" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Satellite Verification</h3>
              <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                Real-time GPS deforestation checks
              </p>
              <div className="flex items-center text-sm font-semibold text-blue-700">
                View Status
                <ChevronRight size={18} className="ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => router.push('/shipments/list')}
              className="group bg-white hover:bg-gray-50 p-8 rounded-2xl shadow-sm border-2 border-gray-200 hover:border-green-300 hover:shadow-md transition-all"
            >
              <div className="p-3 bg-green-100 rounded-xl inline-block mb-4">
                <Download size={32} className="text-green-700" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Compliance Packages</h3>
              <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                Download PDF + TRACES XML documents
              </p>
              <div className="flex items-center text-sm font-semibold text-blue-700">
                Get Documents
                <ChevronRight size={18} className="ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => router.push('/shipments/list')}
              className="group bg-white hover:bg-gray-50 p-8 rounded-2xl shadow-sm border-2 border-gray-200 hover:border-orange-300 hover:shadow-md transition-all"
            >
              <div className="p-3 bg-orange-100 rounded-xl inline-block mb-4">
                <Globe size={32} className="text-orange-700" strokeWidth={2} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">EU DDS Submission</h3>
              <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                TRACES NT ready XML exports
              </p>
              <div className="flex items-center text-sm font-semibold text-blue-700">
                Export XML
                <ChevronRight size={18} className="ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>
        </div>

        {/* ============ CHARTS SECTION ============ */}
        <div className="mb-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
            <div className="flex items-center gap-2 bg-white border-2 border-gray-200 rounded-xl p-1">
              {[
                { key: 'revenue', label: 'Revenue', icon: <DollarSign size={16} /> },
                { key: 'shipments', label: 'Shipments', icon: <BarChart3 size={16} /> },
                { key: 'compliance', label: 'Compliance', icon: <PieChartIcon size={16} /> },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveChart(tab.key as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    activeChart === tab.key 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Chart - 2 cols */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-900">
                  {activeChart === 'revenue' && 'Revenue Trend (6 Months)'}
                  {activeChart === 'shipments' && 'Shipments Per Month'}
                  {activeChart === 'compliance' && 'Compliance Distribution'}
                </h3>
                <button
                  onClick={handleExportToExcel}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <FileSpreadsheet size={18} />
                  Export Excel
                </button>
              </div>

              {/* ✅ Revenue Line Chart */}
              {activeChart === 'revenue' && (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af"
                      style={{ fontSize: '13px', fontWeight: 600 }}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      style={{ fontSize: '13px', fontWeight: 600 }}
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#1d4ed8" 
                      strokeWidth={3}
                      dot={{ fill: '#1d4ed8', r: 6, strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 9 }}
                      name="Revenue"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}

              {/* ✅ Shipments Bar Chart */}
              {activeChart === 'shipments' && (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="month" 
                      stroke="#9ca3af"
                      style={{ fontSize: '13px', fontWeight: 600 }}
                    />
                    <YAxis 
                      stroke="#9ca3af"
                      style={{ fontSize: '13px', fontWeight: 600 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="shipments" 
                      fill="#3b82f6" 
                      radius={[8, 8, 0, 0]}
                      name="Shipments"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}

              {/* ✅ Compliance Pie Chart */}
              {activeChart === 'compliance' && (
                complianceChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={complianceChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={(entry: any) => `${entry.name} (${entry.value})`}
                        outerRadius={110}
                        dataKey="value"
                      >
                        {complianceChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <AlertTriangle size={48} className="text-gray-300 mx-auto mb-3" />
                      <p>No compliance data yet</p>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Payment Status Card - 1 col */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Payment Status</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border-2 border-green-200">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-200 rounded-lg">
                      <CheckCircle size={22} className="text-green-700" strokeWidth={2.5} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900">Paid</div>
                      <div className="text-xs text-gray-500">Completed</div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-green-700">{stats.paidShipments}</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-xl border-2 border-yellow-200">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-yellow-200 rounded-lg">
                      <Clock size={22} className="text-yellow-700" strokeWidth={2.5} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900">Unpaid</div>
                      <div className="text-xs text-gray-500">Awaiting payment</div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-yellow-700">{stats.unpaidShipments}</div>
                </div>

                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-200 rounded-lg">
                      <Users size={22} className="text-blue-700" strokeWidth={2.5} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-gray-900">Farmers</div>
                      <div className="text-xs text-gray-500">Total verified</div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-blue-700">{stats.totalFarmers}</div>
                </div>

                <div className="p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-semibold text-gray-700">Payment Rate</span>
                    <span className="font-bold text-blue-600">{stats.paymentSuccessRate}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-blue-600 h-3 rounded-full transition-all duration-700"
                      style={{ width: `${stats.paymentSuccessRate}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============ RECENT SHIPMENTS ============ */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border-2 border-gray-100 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-900">Recent Shipments</h3>
            <button
              onClick={() => router.push('/shipments/list')}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1"
            >
              View All <ChevronRight size={18} />
            </button>
          </div>

          {recentShipments.length === 0 ? (
            <div className="text-center py-16">
              <div className="p-6 bg-gray-100 rounded-full inline-block mb-4">
                <Package size={64} className="text-gray-400" />
              </div>
              <p className="text-gray-600 text-lg mb-6">No shipments yet</p>
              <button
                onClick={() => router.push('/shipments')}
                className="px-8 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg inline-flex items-center gap-2"
              >
                <Upload size={20} />
                Create Your First Shipment
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentShipments.map((shipment) => (
                <button
                  key={shipment.id}
                  onClick={() => router.push(`/shipments/${shipment.id}`)}
                  className="w-full flex items-center justify-between p-5 hover:bg-gray-50 rounded-xl transition-all border-2 border-gray-100 hover:border-blue-200 group"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`p-4 rounded-xl ${
                      shipment.payment_status === 'paid' ? 'bg-green-100' : 'bg-yellow-100'
                    }`}>
                      <Package size={24} className={
                        shipment.payment_status === 'paid' ? 'text-green-700' : 'text-yellow-700'
                      } strokeWidth={2} />
                    </div>
                    <div className="text-left flex-1">
                      <div className="font-bold text-gray-900 mb-1">{shipment.shipment_name}</div>
                      <div className="text-sm text-gray-500 font-medium">
                        {shipment.farmer_count} farmers · {shipment.product_type} → {shipment.destination_country}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className={`text-base font-bold mb-1 ${
                        shipment.payment_status === 'paid' ? 'text-green-700' : 'text-yellow-600'
                      }`}>
                        {shipment.payment_status === 'paid' 
                          ? `₹${(shipment.amount_paid || 0).toLocaleString('en-IN')}` 
                          : 'Unpaid'}
                      </div>
                      <div className="text-xs text-gray-400 font-medium">
                        {new Date(shipment.created_at).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                    <ChevronRight size={24} className="text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ============ SECONDARY ACTIONS ============ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => router.push('/profile')}
            className="flex items-center gap-3 p-5 bg-white hover:bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all group"
          >
            <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-blue-100 transition-colors">
              <FileText size={22} className="text-gray-600 group-hover:text-blue-600 transition-colors" />
            </div>
            <span className="text-sm font-bold text-gray-800 flex-1">Company Profile</span>
            <ChevronRight size={20} className="text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
          </button>

          <button
            onClick={() => router.push('/pricing')}
            className="flex items-center gap-3 p-5 bg-white hover:bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all group"
          >
            <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-blue-100 transition-colors">
              <DollarSign size={22} className="text-gray-600 group-hover:text-blue-600 transition-colors" />
            </div>
            <span className="text-sm font-bold text-gray-800 flex-1">Pricing Plans</span>
            <ChevronRight size={20} className="text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
          </button>

          <button
            onClick={handleExportToExcel}
            className="flex items-center gap-3 p-5 bg-white hover:bg-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-300 transition-all group"
          >
            <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-blue-100 transition-colors">
              <FileSpreadsheet size={22} className="text-gray-600 group-hover:text-blue-600 transition-colors" />
            </div>
            <span className="text-sm font-bold text-gray-800 flex-1">Export Analytics</span>
            <ChevronRight size={20} className="text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
          </button>
        </div>
      </main>
    </div>
  );
}