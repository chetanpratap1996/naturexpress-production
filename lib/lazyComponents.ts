// ============================================================
// FILE 2: lib/lazyComponents.ts
// Lazy loading for heavy components
// ============================================================
/*
import dynamic from 'next/dynamic';

// Lazy load heavy chart library
export const LazyLineChart = dynamic(
  () => import('recharts').then(mod => ({ default: mod.LineChart })),
  { ssr: false }
);

export const LazyBarChart = dynamic(
  () => import('recharts').then(mod => ({ default: mod.BarChart })),
  { ssr: false }
);

export const LazyPieChart = dynamic(
  () => import('recharts').then(mod => ({ default: mod.PieChart })),
  { ssr: false }
);

// Lazy load PDF generator (heavy jsPDF library)
export const generateShipmentPDFLazy = async (data: any, farmers: any[], companyDetails: any) => {
  const { generateShipmentPDF } = await import('./pdfGenerator');
  return generateShipmentPDF(data, farmers, companyDetails);
};

// Lazy load Excel exporter
export const exportToExcelLazy = async (farmers: any[], filename?: string) => {
  const { exportAllFarmersToExcel } = await import('./excelExportService');
  return exportAllFarmersToExcel(farmers, filename);
};
*/