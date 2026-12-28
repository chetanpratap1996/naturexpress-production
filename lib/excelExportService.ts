"use client";
import { downloadExcelWorkbook, type ExcelSheetInput } from './excelHelpers';

// ==================== TYPES ====================

export interface ExportFarmer {
  farmer_name: string;
  village: string;
  district: string;
  state: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  plot_number?: string;
  survey_number?: string;
  phone?: string;
  crop_type?: string;
  satellite_status: string;
  deforestation_detected: boolean;
  gps_verified: boolean;
  created_at: string;
  shipment_name?: string;
}

export interface ExportShipment {
  id: string;
  shipment_name: string;
  product_type: string;
  destination_country: string;
  farmer_count: number;
  total_land_area: number;
  status: string;
  payment_status: string;
  amount_paid: number;
  created_at: string;
  completed_at?: string;
}

// ==================== EXPORT 1: ALL FARMERS ====================

export function exportAllFarmersToExcel(
  farmers: ExportFarmer[],
  filename?: string
): void {
  if (farmers.length === 0) {
    alert('No farmer data to export');
    return;
  }

  const farmersData = farmers.map((f, index) => ({
    'Sr. No.': index + 1,
    'Farmer Name': f.farmer_name,
    'Village': f.village || '-',
    'District': f.district || '-',
    'State': f.state || '-',
    'GPS Latitude': f.gps_latitude,
    'GPS Longitude': f.gps_longitude,
    'Land Area (ha)': f.land_area_hectares,
    'Plot Number': f.plot_number || '-',
    'Survey Number': f.survey_number || '-',
    'Phone': f.phone || '-',
    'Crop Type': f.crop_type || 'Coffee',
    'GPS Verified': f.gps_verified ? 'YES' : 'NO',
    'Satellite Status': f.satellite_status.toUpperCase(),
    'Deforestation Detected': f.deforestation_detected ? 'YES' : 'NO',
    'Shipment': f.shipment_name || '-',
    'Upload Date': new Date(f.created_at).toLocaleDateString('en-IN'),
  }));

  const compliantFarmers = farmers.filter(f => f.satellite_status === 'compliant');
  const riskFarmers = farmers.filter(f => f.satellite_status === 'risk');
  const pendingFarmers = farmers.filter(f => f.satellite_status === 'pending');

  const summaryData = [
    { 'Category': 'Total Farmers', 'Count': farmers.length, 'Percentage': '100%' },
    { 'Category': 'Compliant', 'Count': compliantFarmers.length, 'Percentage': `${((compliantFarmers.length / farmers.length) * 100).toFixed(1)}%` },
    { 'Category': 'Risk Detected', 'Count': riskFarmers.length, 'Percentage': `${((riskFarmers.length / farmers.length) * 100).toFixed(1)}%` },
    { 'Category': 'Pending', 'Count': pendingFarmers.length, 'Percentage': `${((pendingFarmers.length / farmers.length) * 100).toFixed(1)}%` },
    { 'Category': 'GPS Verified', 'Count': farmers.filter(f => f.gps_verified).length, 'Percentage': `${((farmers.filter(f => f.gps_verified).length / farmers.length) * 100).toFixed(1)}%` },
    { 'Category': 'Deforestation Detected', 'Count': farmers.filter(f => f.deforestation_detected).length, 'Percentage': `${((farmers.filter(f => f.deforestation_detected).length / farmers.length) * 100).toFixed(1)}%` },
    { 'Category': 'Total Land Area (ha)', 'Count': farmers.reduce((sum, f) => sum + f.land_area_hectares, 0).toFixed(2), 'Percentage': '-' },
  ];

  const sheets: ExcelSheetInput[] = [
    {
      name: 'All Farmers',
      rows: farmersData,
      columnWidths: [8, 25, 18, 18, 15, 14, 14, 14, 14, 14, 15, 12, 14, 18, 22, 28, 14],
      headerHeight: 30,
    },
    {
      name: 'Compliance Summary',
      rows: summaryData,
      columnWidths: [25, 12, 12],
      headerHeight: 30,
    },
  ];

  if (riskFarmers.length > 0) {
    sheets.push({
      name: '⚠️ Risk Farmers',
      rows: riskFarmers.map((f, index) => ({
        'Sr. No.': index + 1,
        'Farmer Name': f.farmer_name,
        'Village': f.village || '-',
        'District': f.district || '-',
        'State': f.state || '-',
        'GPS Latitude': f.gps_latitude,
        'GPS Longitude': f.gps_longitude,
        'Land Area (ha)': f.land_area_hectares,
        'Shipment': f.shipment_name || '-',
        'Action Required': 'MANUAL VERIFICATION NEEDED',
      })),
      columnWidths: [8, 25, 18, 18, 15, 14, 14, 14, 28, 30],
      headerHeight: 30,
    });
  }

  const exportFilename = filename || `NatureXpress_All_Farmers_${new Date().toISOString().split('T')[0]}.xlsx`;
  void downloadExcelWorkbook(sheets, exportFilename);
}

// ==================== EXPORT 2: SINGLE SHIPMENT FARMERS ====================

export function exportShipmentFarmersToExcel(
  farmers: ExportFarmer[],
  shipmentName: string
): void {
  if (farmers.length === 0) {
    alert('No farmer data to export');
    return;
  }

  const farmersData = farmers.map((f, index) => ({
    'Sr. No.': index + 1,
    'Farmer Name': f.farmer_name,
    'Village': f.village || '-',
    'District': f.district || '-',
    'State': f.state || '-',
    'GPS Latitude': f.gps_latitude,
    'GPS Longitude': f.gps_longitude,
    'Land Area (ha)': f.land_area_hectares,
    'Plot Number': f.plot_number || '-',
    'Survey Number': f.survey_number || '-',
    'Phone': f.phone || '-',
    'Crop Type': f.crop_type || 'Coffee',
    'GPS Verified': f.gps_verified ? '✓ YES' : '✗ NO',
    'Satellite Status': f.satellite_status.toUpperCase(),
    'Deforestation Detected': f.deforestation_detected ? '⚠️ YES' : '✓ NO',
  }));

  const compliant = farmers.filter(f => f.satellite_status === 'compliant').length;
  const risk = farmers.filter(f => f.satellite_status === 'risk').length;
  const pending = farmers.filter(f => f.satellite_status === 'pending').length;
  const totalArea = farmers.reduce((sum, f) => sum + f.land_area_hectares, 0);

  const summaryData = [
    { 'Metric': 'Shipment Name', 'Value': shipmentName },
    { 'Metric': 'Export Date', 'Value': new Date().toLocaleDateString('en-IN') },
    { 'Metric': 'Total Farmers', 'Value': farmers.length },
    { 'Metric': 'Compliant Farmers', 'Value': compliant },
    { 'Metric': 'Risk Farmers', 'Value': risk },
    { 'Metric': 'Pending Farmers', 'Value': pending },
    { 'Metric': 'Compliance Rate', 'Value': `${((compliant / farmers.length) * 100).toFixed(1)}%` },
    { 'Metric': 'Total Land Area (ha)', 'Value': totalArea.toFixed(2) },
    { 'Metric': 'Avg Land Per Farmer (ha)', 'Value': (totalArea / farmers.length).toFixed(2) },
  ];

  const safeShipmentName = shipmentName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
  void downloadExcelWorkbook(
    [
      {
        name: 'Farmer Details',
        rows: farmersData,
        columnWidths: [8, 25, 18, 18, 15, 14, 14, 14, 14, 14, 15, 12, 14, 18, 22],
        headerHeight: 30,
      },
      {
        name: 'Summary',
        rows: summaryData,
        columnWidths: [28, 22],
        headerHeight: 30,
      },
    ],
    `${safeShipmentName}_Farmers_${new Date().toISOString().split('T')[0]}.xlsx`
  );
}

// ==================== EXPORT 3: REVENUE REPORT ====================

export function exportRevenueReportToExcel(
  shipments: ExportShipment[],
  monthlyData: { month: string; revenue: number; shipments: number }[],
  stats: {
    totalRevenue: number;
    revenueThisMonth: number;
    averageOrderValue: number;
    paymentSuccessRate: number;
    paidShipments: number;
    unpaidShipments: number;
  }
): void {
  const summaryData = [
    { 'Metric': 'Report Generated', 'Value': new Date().toLocaleString('en-IN') },
    { 'Metric': '', 'Value': '' },
    { 'Metric': '--- REVENUE METRICS ---', 'Value': '' },
    { 'Metric': 'Total Revenue (₹)', 'Value': stats.totalRevenue },
    { 'Metric': 'Revenue This Month (₹)', 'Value': stats.revenueThisMonth },
    { 'Metric': 'Average Order Value (₹)', 'Value': stats.averageOrderValue },
    { 'Metric': '', 'Value': '' },
    { 'Metric': '--- SHIPMENT METRICS ---', 'Value': '' },
    { 'Metric': 'Total Shipments', 'Value': shipments.length },
    { 'Metric': 'Paid Shipments', 'Value': stats.paidShipments },
    { 'Metric': 'Unpaid Shipments', 'Value': stats.unpaidShipments },
    { 'Metric': 'Payment Success Rate', 'Value': `${stats.paymentSuccessRate}%` },
  ];

  const monthlyExport = monthlyData.map(m => ({
    'Month': m.month,
    'Revenue (₹)': m.revenue,
    'Shipments': m.shipments,
    'Avg Per Shipment (₹)': m.shipments > 0 ? Math.round(m.revenue / m.shipments) : 0,
  }));

  const paidShipments = shipments.filter(s => s.payment_status === 'paid');
  const paidData = paidShipments.map((s, i) => ({
    'Sr. No.': i + 1,
    'Shipment Name': s.shipment_name,
    'Product': s.product_type,
    'Destination': s.destination_country,
    'Farmers': s.farmer_count,
    'Land Area (ha)': s.total_land_area?.toFixed(2) || '0',
    'Amount Paid (₹)': s.amount_paid || 0,
    'Completed Date': s.completed_at ? new Date(s.completed_at).toLocaleDateString('en-IN') : 'N/A',
  }));

  void downloadExcelWorkbook(
    [
      { name: 'Revenue Summary', rows: summaryData, columnWidths: [28, 22], headerHeight: 30 },
      { name: 'Monthly Revenue', rows: monthlyExport, columnWidths: [12, 15, 12, 22], headerHeight: 30 },
      { name: 'Paid Shipments', rows: paidData, columnWidths: [8, 30, 15, 15, 10, 15, 18, 18], headerHeight: 30 },
    ],
    `NatureXpress_Revenue_Report_${new Date().toISOString().split('T')[0]}.xlsx`
  );
}
