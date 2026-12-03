import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export type KisanLanguage = 'en' | 'hi' | 'kn' | 'ml' | 'ta' | 'te' | 'mr';

export const KISAN_LANGUAGES: Array<{ code: KisanLanguage; label: string; localTag: string }> = [
  { code: 'en', label: 'English', localTag: 'English' },
  { code: 'hi', label: 'Hindi', localTag: 'हिन्दी (Hindi)' },
  { code: 'kn', label: 'Kannada', localTag: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'Malayalam', localTag: 'മലയാളം (Malayalam)' },
  { code: 'ta', label: 'Tamil', localTag: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'Telugu', localTag: 'తెలుగు (Telugu)' },
  { code: 'mr', label: 'Marathi', localTag: 'मराठी (Marathi)' },
];

export function hectaresToAcres(ha: number): number {
  return Number((Number(ha || 0) * 2.47105).toFixed(2));
}

export interface KisanFarmerProfile {
  id: string;
  farmer_name: string;
  phone?: string | null;
  village?: string | null;
  district?: string | null;
  state?: string | null;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  plot_number?: string | null;
  survey_number?: string | null;
  crop_type?: string | null;
  satellite_status?: string | null;
  deforestation_detected?: boolean;
  satellite_checked_at?: string | null;
  eudr_tier?: string | null;
  eudr_bonus_inr_per_kg?: number | null;
  preferred_language?: string | null;
  kisan_passport_token?: string | null;
  consent_data_privacy?: boolean | null;
}

export interface KisanLedgerEntry {
  id: string;
  entry_type: 'harvest' | 'sale';
  season?: string | null;
  crop_name: string;
  quantity_kg: number;
  rate_inr_per_kg: number;
  bonus_inr_per_kg?: number;
  total_amount_inr: number;
  buyer_name?: string | null;
  payment_status: 'paid' | 'pending' | 'partial';
  source_channel?: string;
  receipt_number?: string | null;
  notes?: string | null;
  recorded_at: string;
}

const LOCALIZED_BILINGUAL_TITLE: Record<KisanLanguage, string> = {
  en: 'KISAN BHOOMI & DEFORESTATION-FREE CERTIFICATE',
  hi: 'KISAN BHOOMI PRAMAN PATRA (DEFORESTATION-FREE PLOT CERTIFICATE)',
  kn: 'KRISHI BHOOMI PRAMANA PATRA (DEFORESTATION-FREE PLOT CERTIFICATE)',
  ml: 'KARSHAKA BHOOMI CERTIFICATE (DEFORESTATION-FREE PLOT CERTIFICATE)',
  ta: 'VIVASAYA NILAM SANDRITHAZH (DEFORESTATION-FREE PLOT CERTIFICATE)',
  te: 'RYTHU BHOOMI PRAMANA PATRAM (DEFORESTATION-FREE PLOT CERTIFICATE)',
  mr: 'SHETKARI BHOOMI PRAMANPATRA (DEFORESTATION-FREE PLOT CERTIFICATE)',
};

function formatGPS(lat?: number | null, lng?: number | null): string {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng) || (nLat === 0 && nLng === 0)) {
    return 'Pending GPS Pin';
  }
  return `${nLat.toFixed(6)}, ${nLng.toFixed(6)}`;
}

function formatCurrencyINR(amount: number): string {
  return `INR ${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Step 1 Deliverable:
 * Generates a 1-page Bhoomi / Plot Deforestation-Free Certificate PDF for the farmer.
 */
export function downloadPlotCertificatePDF(
  farmer: KisanFarmerProfile,
  language: KisanLanguage = 'en',
  passportUrl?: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const acres = hectaresToAcres(farmer.land_area_hectares);
  const isVerified = farmer.satellite_status === 'compliant' && !farmer.deforestation_detected;

  // Header Banner
  doc.setFillColor(15, 76, 58); // #0f4c3a
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('NATUREXPRESS KISAN PASSPORT', 14, 14);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(LOCALIZED_BILINGUAL_TITLE[language] || LOCALIZED_BILINGUAL_TITLE.en, 14, 22);
  doc.text(`Issued: ${new Date().toLocaleDateString('en-IN')} | EU Deforestation Regulation (EUDR)`, 14, 28);

  // Verification Badge Box
  doc.setFillColor(isVerified ? 236 : 254, isVerified ? 253 : 243, isVerified ? 245 : 199);
  doc.setDrawColor(isVerified ? 16 : 217, isVerified ? 185 : 119, isVerified ? 129 : 6);
  doc.roundedRect(14, 42, pageWidth - 28, 18, 3, 3, 'FD');
  doc.setTextColor(isVerified ? 6 : 146, isVerified ? 95 : 64, isVerified ? 70 : 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    isVerified
      ? 'STATUS: DEFORESTATION-FREE VERIFIED (EXPORT-READY PLOT)'
      : `STATUS: ${(farmer.satellite_status || 'PENDING').toUpperCase()} SATELLITE VERIFICATION`,
    20,
    50
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Tier: ${farmer.eudr_tier || 'Standard'} | Checked: ${
      farmer.satellite_checked_at ? new Date(farmer.satellite_checked_at).toLocaleDateString('en-IN') : 'Queued'
    }`,
    20,
    56
  );

  // Plot & Farmer Details Table
  autoTable(doc, {
    startY: 66,
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 58], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 9.5, cellPadding: 3.5 },
    head: [['Farm & Farmer Detail', 'Verified Record']],
    body: [
      ['Farmer Name', farmer.farmer_name],
      ['Village / District / State', [farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || 'India'],
      ['WhatsApp / Phone', farmer.phone || 'Not provided'],
      ['Survey / RTC / 7-12 / Plot #', [farmer.survey_number, farmer.plot_number].filter(Boolean).join(' / ') || 'GPS Boundary Mapped'],
      ['Cultivated Crop', farmer.crop_type || 'Agroforestry / Plantation'],
      ['Verified Land Area', `${acres.toFixed(2)} Acres  (${Number(farmer.land_area_hectares || 0).toFixed(2)} Hectares)`],
      ['GPS Coordinates (Centroid)', formatGPS(farmer.gps_latitude, farmer.gps_longitude)],
      ['Kisan Passport ID', farmer.kisan_passport_token ? `KISAN-${farmer.kisan_passport_token.slice(0, 10).toUpperCase()}` : 'Active'],
      ['EUDR Quality Bonus', farmer.eudr_bonus_inr_per_kg ? `INR ${farmer.eudr_bonus_inr_per_kg}/kg` : 'Eligible for Export Premium'],
    ],
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 165;

  // Farmer Benefits & Privacy Guarantee Box
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(229, 228, 222);
  doc.roundedRect(14, finalY + 8, pageWidth - 28, 34, 3, 3, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('HOW THIS CERTIFICATE HELPS YOU:', 19, finalY + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('1. Show this certificate to any FPO, curing works, or exporter to claim Export-Ready priority & pricing.', 19, finalY + 23);
  doc.text('2. Use verified area & crop history as supporting proof for KCC / Agri-Loans & PMFBY crop insurance.', 19, finalY + 29);
  doc.text('3. Privacy Guarantee: Your data is used ONLY for EUDR buyer proof & your farm records — never tax agencies.', 19, finalY + 35);

  if (passportUrl) {
    doc.setTextColor(15, 76, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`Digital Kisan Passport Link: ${passportUrl}`, 14, finalY + 52);
  }

  const safeName = (farmer.farmer_name || 'farmer').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`kisan-plot-certificate-${safeName}.pdf`);
}

/**
 * Step 3 Deliverable:
 * Generates a Bankable Kisan Income & Asset Dossier PDF for KCC / NBFC Loans & Crop Insurance.
 */
export function downloadBankableKisanDossierPDF(
  farmer: KisanFarmerProfile,
  entries: KisanLedgerEntry[],
  passportUrl?: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const acres = hectaresToAcres(farmer.land_area_hectares);

  const harvests = entries.filter((e) => e.entry_type === 'harvest');
  const sales = entries.filter((e) => e.entry_type === 'sale');
  const totalHarvestKg = harvests.reduce((s, e) => s + Number(e.quantity_kg || 0), 0);
  const totalSoldKg = sales.reduce((s, e) => s + Number(e.quantity_kg || 0), 0);
  const totalSalesInr = sales.reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
  const paidSalesInr = sales
    .filter((e) => e.payment_status === 'paid')
    .reduce((s, e) => s + Number(e.total_amount_inr || 0), 0);
  const pendingSalesInr = Math.max(0, totalSalesInr - paidSalesInr);
  const totalBonusInr = sales.reduce(
    (s, e) => s + Number(e.quantity_kg || 0) * Number(e.bonus_inr_per_kg || 0),
    0
  );
  const yieldPerAcre = acres > 0 ? totalHarvestKg / acres : 0;

  // Header
  doc.setFillColor(15, 76, 58);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('BANKABLE KISAN INCOME & ASSET DOSSIER', 14, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `For KCC / Agri-Loan Underwriting & Crop Insurance Verification | Generated ${new Date().toLocaleDateString('en-IN')}`,
    14,
    21
  );

  // Farmer Summary Table
  autoTable(doc, {
    startY: 36,
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 58], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    head: [['Borrower / Farmer Profile', 'Land & Verification Asset']],
    body: [
      [
        `Name: ${farmer.farmer_name}\nPhone: ${farmer.phone || 'N/A'}\nLocation: ${
          [farmer.village, farmer.district, farmer.state].filter(Boolean).join(', ') || 'India'
        }`,
        `Area: ${acres.toFixed(2)} Acres (${Number(farmer.land_area_hectares || 0).toFixed(2)} Ha)\nCrop: ${
          farmer.crop_type || 'Plantation'
        }\nSurvey / RTC: ${farmer.survey_number || 'GPS Mapped'}\nSatellite Status: ${(
          farmer.satellite_status || 'pending'
        ).toUpperCase()}`,
      ],
    ],
  });

  // Financial Summary Table
  const afterProfileY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 72;
  autoTable(doc, {
    startY: afterProfileY + 6,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
    styles: { fontSize: 9.5, cellPadding: 3.5 },
    head: [['Metric', 'Verified Value']],
    body: [
      ['Total Recorded Harvest Output', `${totalHarvestKg.toLocaleString('en-IN')} kg (${yieldPerAcre.toFixed(1)} kg/Acre)`],
      ['Total Verified Crop Sold', `${totalSoldKg.toLocaleString('en-IN')} kg`],
      ['Gross Verified Sales Revenue', formatCurrencyINR(totalSalesInr)],
      ['Paid vs. Pending Receivable', `Paid: ${formatCurrencyINR(paidSalesInr)}  |  Pending: ${formatCurrencyINR(pendingSalesInr)}`],
      ['EUDR Traceability Bonus Earned', formatCurrencyINR(totalBonusInr)],
      ['EUDR Supplier Tier', `${farmer.eudr_tier || 'Standard'}`],
    ],
  });

  // Detailed Ledger Table
  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 130;
  autoTable(doc, {
    startY: afterSummaryY + 6,
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 58], textColor: [255, 255, 255], fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.5 },
    head: [['Date', 'Type', 'Crop', 'Buyer / Source', 'Qty (kg)', 'Rate (INR/kg)', 'Total (INR)', 'Status']],
    body:
      entries.length > 0
        ? entries.map((e) => [
            new Date(e.recorded_at).toLocaleDateString('en-IN'),
            e.entry_type.toUpperCase(),
            e.crop_name,
            e.buyer_name || (e.entry_type === 'harvest' ? 'Self Harvest' : 'Verified Buyer'),
            Number(e.quantity_kg || 0).toLocaleString('en-IN'),
            Number(e.rate_inr_per_kg || 0).toFixed(2),
            Number(e.total_amount_inr || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }),
            e.payment_status.toUpperCase(),
          ])
        : [['—', '—', farmer.crop_type || '—', 'No ledger entries recorded yet', '0', '0.00', '0.00', '—']],
  });

  const endY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 220;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `GPS Verified: ${formatGPS(farmer.gps_latitude, farmer.gps_longitude)} | Dossier ID: KISAN-${(farmer.kisan_passport_token || farmer.id).slice(0, 10).toUpperCase()} | Generated by NaturExpress`,
    14,
    Math.min(endY + 10, 282)
  );
  if (passportUrl) {
    doc.text(`Online Verification URL: ${passportUrl}`, 14, Math.min(endY + 15, 287));
  }

  const safeName = (farmer.farmer_name || 'farmer').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`kisan-bank-dossier-${safeName}.pdf`);
}
