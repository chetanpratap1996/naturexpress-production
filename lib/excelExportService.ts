"use client";
import * as XLSX from 'xlsx';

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

// ==================== STYLE HELPERS ====================

function getHeaderStyle() {
  return {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
    fill: { fgColor: { rgb: '1D4ED8' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: {
      top: { style: 'thin', color: { rgb: 'FFFFFF' } },
      bottom: { style: 'thin', color: { rgb: 'FFFFFF' } },
      left: { style: 'thin', color: { rgb: 'FFFFFF' } },
      right: { style: 'thin', color: { rgb: 'FFFFFF' } },
    },
  };
}

function getCompliantStyle() {
  return {
    font: { bold: true, color: { rgb: '166534' } },
    fill: { fgColor: { rgb: 'DCFCE7' } },
    alignment: { horizontal: 'center' },
  };
}

function getRiskStyle() {
  return {
    font: { bold: true, color: { rgb: '991B1B' } },
    fill: { fgColor: { rgb: 'FEE2E2' } },
    alignment: { horizontal: 'center' },
  };
}

function getPendingStyle() {
  return {
    font: { bold: true, color: { rgb: '92400E' } },
    fill: { fgColor: { rgb: 'FEF3C7' } },
    alignment: { horizontal: 'center' },
  };
}

// Apply styles to a range of cells
function applyHeaderStyles(ws: XLSX.WorkSheet, headerRow: number, colCount: number) {
  const headerStyle = getHeaderStyle();
  for (let col = 0; col < colCount; col++) {
    const cellRef = XLSX.utils.encode_cell({ r: headerRow, c: col });
    if (ws[cellRef]) {
      ws[cellRef].s = headerStyle;
    }
  }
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

  const wb = XLSX.utils.book_new();

  // Sheet 1: All Farmers Data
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

  const ws1 = XLSX.utils.json_to_sheet(farmersData);

  // Column widths
  ws1['!cols'] = [
    { wch: 8 },   // Sr No
    { wch: 25 },  // Farmer Name
    { wch: 18 },  // Village
    { wch: 18 },  // District
    { wch: 15 },  // State
    { wch: 14 },  // GPS Lat
    { wch: 14 },  // GPS Long
    { wch: 14 },  // Land Area
    { wch: 14 },  // Plot Number
    { wch: 14 },  // Survey Number
    { wch: 15 },  // Phone
    { wch: 12 },  // Crop Type
    { wch: 14 },  // GPS Verified
    { wch: 18 },  // Satellite Status
    { wch: 22 },  // Deforestation
    { wch: 28 },  // Shipment
    { wch: 14 },  // Upload Date
  ];

  // Row height for header
  ws1['!rows'] = [{ hpt: 30 }];

  XLSX.utils.book_append_sheet(wb, ws1, 'All Farmers');

  // Sheet 2: Compliance Summary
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

  const ws2 = XLSX.utils.json_to_sheet(summaryData);
  ws2['!cols'] = [{ wch: 25 }, { wch: 12 }, { wch: 12 }];
  ws2['!rows'] = [{ hpt: 30 }];

  XLSX.utils.book_append_sheet(wb, ws2, 'Compliance Summary');

  // Sheet 3: Risk Farmers Only
  if (riskFarmers.length > 0) {
    const riskData = riskFarmers.map((f, index) => ({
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
    }));

    const ws3 = XLSX.utils.json_to_sheet(riskData);
    ws3['!cols'] = [
      { wch: 8 }, { wch: 25 }, { wch: 18 }, { wch: 18 },
      { wch: 15 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
      { wch: 28 }, { wch: 30 },
    ];
    ws3['!rows'] = [{ hpt: 30 }];
    XLSX.utils.book_append_sheet(wb, ws3, '⚠️ Risk Farmers');
  }

  // Download
  const exportFilename = filename || `NatureXpress_All_Farmers_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, exportFilename);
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

  const wb = XLSX.utils.book_new();

  // Sheet 1: Farmer Details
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

  const ws1 = XLSX.utils.json_to_sheet(farmersData);

  ws1['!cols'] = [
    { wch: 8 }, { wch: 25 }, { wch: 18 }, { wch: 18 },
    { wch: 15 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
    { wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 12 },
    { wch: 14 }, { wch: 18 }, { wch: 22 },
  ];
  ws1['!rows'] = [{ hpt: 30 }];

  XLSX.utils.book_append_sheet(wb, ws1, 'Farmer Details');

  // Sheet 2: Quick Summary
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

  const ws2 = XLSX.utils.json_to_sheet(summaryData);
  ws2['!cols'] = [{ wch: 28 }, { wch: 22 }];
  ws2['!rows'] = [{ hpt: 30 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Summary');

  const safeShipmentName = shipmentName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
  XLSX.writeFile(wb, `${safeShipmentName}_Farmers_${new Date().toISOString().split('T')[0]}.xlsx`);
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
  const wb = XLSX.utils.book_new();

  // Sheet 1: Revenue Summary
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

  const ws1 = XLSX.utils.json_to_sheet(summaryData);
  ws1['!cols'] = [{ wch: 28 }, { wch: 22 }];
  ws1['!rows'] = [{ hpt: 30 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Revenue Summary');

  // Sheet 2: Monthly Revenue
  const monthlyExport = monthlyData.map(m => ({
    'Month': m.month,
    'Revenue (₹)': m.revenue,
    'Shipments': m.shipments,
    'Avg Per Shipment (₹)': m.shipments > 0 ? Math.round(m.revenue / m.shipments) : 0,
  }));

  const ws2 = XLSX.utils.json_to_sheet(monthlyExport);
  ws2['!cols'] = [{ wch: 12 }, { wch: 15 }, { wch: 12 }, { wch: 22 }];
  ws2['!rows'] = [{ hpt: 30 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Monthly Revenue');

  // Sheet 3: Paid Shipments Detail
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

  const ws3 = XLSX.utils.json_to_sheet(paidData);
  ws3['!cols'] = [
    { wch: 8 }, { wch: 30 }, { wch: 15 }, { wch: 15 },
    { wch: 10 }, { wch: 15 }, { wch: 18 }, { wch: 18 },
  ];
  ws3['!rows'] = [{ hpt: 30 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'Paid Shipments');

  XLSX.writeFile(wb, `NatureXpress_Revenue_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
}