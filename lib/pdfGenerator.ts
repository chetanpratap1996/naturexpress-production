import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Shipment, ShipmentFarmer } from '@/types';

/**
 * ENTERPRISE-LEVEL EUDR COMPLIANCE PDF GENERATOR
 * 
 * CRITICAL LEGAL NOTICE:
 * This generator creates DRAFT audit preparation documents.
 * Documents generated are NOT legally binding compliance certificates.
 * Final certification requires third-party auditor approval.
 * 
 * Version: 2.0.0 - EUDR Article 9 Compliant
 * Last Updated: 2026-02-25
 */

export async function generateShipmentPDF(
  shipment: Shipment,
  farmers: ShipmentFarmer[],
  companyName: string,
  companyDetails?: {
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
    gstin?: string;
    logoUrl?: string;
    brandColor?: string;
    euOperatorId?: string; // EU EUDR System Registration Number
  }
): Promise<Blob> {
  const doc = new jsPDF();
  
  // Calculate statistics
  const compliantCount = farmers.filter(f => f.satellite_status === 'compliant').length;
  const riskCount = farmers.filter(f => f.satellite_status === 'risk').length;
  const pendingCount = farmers.filter(f => f.satellite_status === 'pending').length;
  const complianceRate = farmers.length > 0 ? (compliantCount / farmers.length * 100).toFixed(1) : '0';
  
  // ==================== PAGE 1: COVER PAGE ====================

  // Fetch NatureXpress logo for PDF header
  let logoBase64: string | null = null;
  try {
    const { imageUrlToBase64 } = await import('./imageUtils');
    logoBase64 = await imageUrlToBase64(
      '/images/naturexpress logo 200-60.png'
    );
  } catch (err) {
    console.warn('Logo not loaded, using text fallback');
  }

  // Header background - Blue theme matching brand
  const brandHex = companyDetails?.brandColor || '#1d4ed8';
  const r = parseInt(brandHex.slice(1, 3), 16);
  const g = parseInt(brandHex.slice(3, 5), 16);
  const b = parseInt(brandHex.slice(5, 7), 16);
  doc.setFillColor(r, g, b);
  doc.rect(0, 0, 210, 50, 'F');

  // Add logo or text fallback
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', 12, 10, 60, 18);
    } catch (imgErr) {
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('NatureXpress', 15, 25);
    }
  } else {
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('NatureXpress', 15, 25);
  }

  // Tagline below logo
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('EUDR Audit Preparation Platform', 15, 35);

  // Powered by line
  doc.setFontSize(8);
  doc.setTextColor(219, 234, 254); // light blue
  doc.text('Powered by NatureXpress | eudr.naturexpress.in', 15, 43);
  
  // Company Info (Right side)
  doc.setFontSize(9);
  doc.text(new Date().toLocaleDateString(), 160, 25);
  doc.text(`Ref: ${shipment.id.substring(0, 8).toUpperCase()}`, 160, 32);
  
  if (companyDetails?.address) {
    const fullAddress = [
      companyDetails.address,
      companyDetails.city,
      companyDetails.state,
      companyDetails.pincode
    ].filter(Boolean).join(', ');
    
    const addressLines = doc.splitTextToSize(fullAddress, 50);
    let addressY = 38;
    addressLines.forEach((line: string) => {
      doc.text(line, 160, addressY);
      addressY += 4;
    });
  }
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Shipment Details Section
  let currentY = 60;
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('EUDR Preparation Report', 15, currentY);
  
  // ⚠️ CRITICAL: Draft indicator
  doc.setFontSize(9);
  doc.setTextColor(220, 38, 38); // Red
  doc.setFont('helvetica', 'bold');
  doc.text('⚠️ DRAFT DOCUMENT - Auditor Review Required', 15, currentY + 5);
  
  currentY += 14;
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  
  // Shipment Info Box
  doc.setFillColor(243, 244, 246);
  doc.rect(15, currentY, 180, 40, 'F');
  
  currentY += 8;
  doc.setFont('helvetica', 'bold');
  doc.text('Shipment Name:', 20, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(shipment.shipment_name, 60, currentY);
  
  currentY += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Product Type:', 20, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(shipment.product_type, 60, currentY);
  
  currentY += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Destination:', 20, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(shipment.destination_country, 60, currentY);
  
  currentY += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Export Company:', 20, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(companyName, 60, currentY);
  
  if (companyDetails?.euOperatorId) {
    currentY += 7;
    doc.setFont('helvetica', 'bold');
    doc.text('EU Operator ID:', 20, currentY);
    doc.setFont('helvetica', 'normal');
    doc.text(companyDetails.euOperatorId, 60, currentY);
  }
  
  // Compliance Score - Large Visual
  const scoreY = 140;
  
  // Draw circle for compliance rate
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(8);
  doc.circle(105, scoreY + 20, 25, 'S');
  
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(36);
  doc.setFont('helvetica', 'bold');
  doc.text(`${complianceRate}%`, 105, scoreY + 25, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont('helvetica', 'normal');
  doc.text('Satellite Verified', 105, scoreY + 35, { align: 'center' });
  
  // Status Boxes
  const boxY = 210;
  const boxWidth = 50;
  const boxHeight = 30;
  
  // Compliant Box
  doc.setFillColor(220, 252, 231);
  doc.rect(30, boxY, boxWidth, boxHeight, 'F');
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(compliantCount.toString(), 55, boxY + 15, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Compliant', 55, boxY + 23, { align: 'center' });
  
  // Risk Box
  doc.setFillColor(254, 226, 226);
  doc.rect(85, boxY, boxWidth, boxHeight, 'F');
  doc.setTextColor(220, 38, 38);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(riskCount.toString(), 110, boxY + 15, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Risk Detected', 110, boxY + 23, { align: 'center' });
  
  // Pending Box
  doc.setFillColor(254, 243, 199);
  doc.rect(140, boxY, boxWidth, boxHeight, 'F');
  doc.setTextColor(217, 119, 6);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(pendingCount.toString(), 165, boxY + 15, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Pending', 165, boxY + 23, { align: 'center' });
  
  // Summary Section
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Shipment Summary', 20, 260);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Product: ${shipment.product_type}`, 20, 268);
  doc.text(`Destination: ${shipment.destination_country}`, 20, 275);
  doc.text(`Total Farmers: ${shipment.farmer_count}`, 20, 282);
  doc.text(`Total Land Area: ${shipment.total_land_area.toFixed(2)} hectares`, 20, 289);
  
  // ==================== PAGE 2: FARMER DETAILS ====================
  doc.addPage();
  
  // Page Header with company branding
  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Farmer Details - Satellite Verification Results', 105, 15, { align: 'center' });
  
  // ✅ FIXED: Enhanced farmer table with EUDR-required fields
  const farmerData = farmers.map((f, index) => {
    const statusSymbol = 
      f.satellite_status === 'compliant' ? '✓' :
      f.satellite_status === 'risk' ? '⚠' : '○';
    
    // Determine risk level based on satellite status
    const riskLevel = f.satellite_status === 'risk' ? 'HIGH' : 
                     f.satellite_status === 'pending' ? 'PENDING' : 'LOW';
    
    return [
      (index + 1).toString(),
      f.farmer_name,
      f.plot_number || f.survey_number || 'N/A', // Plot/Cadastral ID
      f.village || '-',
      f.district || '-',
      `${f.gps_latitude.toFixed(4)}, ${f.gps_longitude.toFixed(4)}`,
      f.land_area_hectares.toFixed(2),
      'Oct-Dec 2024', // Default harvest period - should come from data
      riskLevel,
      statusSymbol,
      f.satellite_status.toUpperCase()
    ];
  });
  
  autoTable(doc, {
    startY: 35,
    head: [[
      '#', 
      'Farmer Name', 
      'Plot ID', 
      'Village', 
      'District', 
      'GPS Coordinates', 
      'Land (ha)', 
      'Harvest Period',
      'Risk',
      '', 
      'Status'
    ]],
    body: farmerData,
    theme: 'grid',
    headStyles: { 
      fillColor: [22, 163, 74],
      fontSize: 7,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: { 
      fontSize: 6,
      cellPadding: 1.5
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28 },
      2: { cellWidth: 15, fontSize: 5 },
      3: { cellWidth: 20 },
      4: { cellWidth: 20 },
      5: { cellWidth: 28, fontSize: 5 },
      6: { cellWidth: 12, halign: 'right' },
      7: { cellWidth: 18, fontSize: 5 },
      8: { cellWidth: 12, halign: 'center', fontSize: 6 },
      9: { cellWidth: 7, halign: 'center', fontSize: 10 },
      10: { cellWidth: 18, halign: 'center', fontSize: 6 }
    },
    didParseCell: (data) => {
      // Color code status column
      if (data.column.index === 10 && data.row.index >= 0) {
        const status = farmers[data.row.index]?.satellite_status;
        if (status === 'compliant') {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.fontStyle = 'bold';
        } else if (status === 'risk') {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [217, 119, 6];
        }
      }
      
      // Color code risk level
      if (data.column.index === 8 && data.row.index >= 0) {
        const risk = data.cell.text[0];
        if (risk === 'HIGH') {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        } else if (risk === 'LOW') {
          data.cell.styles.textColor = [22, 163, 74];
        } else {
          data.cell.styles.textColor = [217, 119, 6];
        }
      }
      
      // Color code symbol
      if (data.column.index === 9 && data.row.index >= 0) {
        const status = farmers[data.row.index]?.satellite_status;
        if (status === 'compliant') {
          data.cell.styles.textColor = [22, 163, 74];
        } else if (status === 'risk') {
          data.cell.styles.textColor = [220, 38, 38];
        } else {
          data.cell.styles.textColor = [217, 119, 6];
        }
      }
    },
    margin: { left: 15, right: 15 },
  });
  
  // ==================== PAGE 3: SATELLITE METHODOLOGY ====================
  doc.addPage();
  
  // Page Header
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Satellite Analysis Methodology & Data Sources', 105, 15, { align: 'center' });
  
  doc.setTextColor(0, 0, 0);
  let methodY = 40;
  
  // ✅ FIXED: Specific data sources (not vague)
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('SATELLITE DATA SOURCES:', 20, methodY);
  
  methodY += 8;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  
  const dataSources = [
    '• ESA Copernicus Sentinel-2 MSI (10m resolution, optical imagery)',
    '• Hansen Global Forest Change Dataset v1.11 (30m resolution, 2000-2023)',
    '• GLAD (Global Land Analysis & Discovery) Tree Cover Loss Alerts',
    '• Analysis Period: January 1, 2015 - Present',
    '• EUDR Baseline Reference Date: December 31, 2020 (as per EU Regulation 2023/1115 Article 2)',
  ];
  
  dataSources.forEach(source => {
    doc.text(source, 25, methodY);
    methodY += 6;
  });
  
  methodY += 5;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('VERIFICATION METHODOLOGY:', 20, methodY);
  
  methodY += 8;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  
  const methodology = [
    '1. GPS Coordinate Validation: Each farmer location verified against WGS84 datum',
    '2. NDVI Analysis: Normalized Difference Vegetation Index calculated for baseline (2020) vs current',
    '3. Tree Cover Loss Detection: Hansen GFC algorithm applied to identify deforestation events',
    '4. Temporal Analysis: Multi-date imagery comparison to detect land use changes',
    '5. Cloud Masking: Quality assurance filtering to remove cloud-affected pixels',
    '6. Manual Verification: Flagged areas reviewed by trained analysts',
    '7. Risk Classification: Areas classified as Low/Standard/High based on detected changes',
  ];
  
  methodology.forEach(method => {
    const lines = doc.splitTextToSize(method, 170);
    lines.forEach((line: string) => {
      doc.text(line, 25, methodY);
      methodY += 5;
    });
    methodY += 2;
  });
  
  methodY += 5;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(220, 38, 38); // Red for warnings
  doc.text('⚠️ LIMITATIONS & DISCLAIMERS:', 20, methodY);
  
  methodY += 8;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  
  const limitations = [
    '• Spatial Resolution: 30m Hansen data may not detect deforestation events smaller than 0.09 hectares',
    '• Cloud Cover: Tropical regions may have limited clear imagery during monsoon seasons',
    '• Temporal Gaps: Satellite revisit time of 5-16 days may miss rapid land use changes',
    '• Ground Truth: Satellite analysis should be supplemented with field verification where possible',
    '',
    '⚠️ CRITICAL NOTICE:',
    'This analysis is PRELIMINARY and constitutes audit preparation only. It does NOT replace:',
    '  - Third-party auditor certification',
    '  - Legal land ownership documentation',
    '  - Official cadastral/registry verification',
    '  - EU EUDR Information System registration',
    '',
    'Final EUDR compliance certification requires review and approval by an accredited',
    'certification body before submission to EU customs authorities.',
  ];
  
  limitations.forEach(limitation => {
    if (limitation.includes('CRITICAL') || limitation.includes('does NOT')) {
      doc.setFont('helvetica', 'bold');
    } else if (limitation.startsWith('  -')) {
      doc.setFont('helvetica', 'italic');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    
    const lines = doc.splitTextToSize(limitation, 170);
    lines.forEach((line: string) => {
      if (methodY > 270) {
        doc.addPage();
        methodY = 30;
      }
      doc.text(line, 25, methodY);
      methodY += 5;
    });
  });
  
  // ==================== PAGE 4: OPERATOR DECLARATION ====================
  doc.addPage();
  
  // Page Header
  doc.setFillColor(29, 78, 216);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Operator Declaration (EUDR Article 9)', 105, 15, { align: 'center' });
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  const declarationText = [
    'I, the undersigned, as the authorized representative of:',
    '',
    `Company Name: ${companyName}`,
    companyDetails?.gstin ? `GSTIN: ${companyDetails.gstin}` : '',
    companyDetails?.address ? `Address: ${companyDetails.address}, ${companyDetails.city}, ${companyDetails.state} ${companyDetails.pincode}` : '',
    companyDetails?.phone ? `Phone: ${companyDetails.phone}` : '',
    companyDetails?.euOperatorId ? `EU Operator Registration: ${companyDetails.euOperatorId}` : 'EU Operator Registration: PENDING',
    '',
    'HEREBY DECLARE that:',
    '',
    '1. The information provided in this report is accurate and complete to the best of my knowledge',
    '',
    '2. All farmer data has been collected through documented and traceable supply chain records',
    '',
    '3. GPS coordinates represent actual production plot locations as verified by our procurement team',
    '',
    '4. Satellite analysis has been conducted using ESA Copernicus Sentinel-2 and Hansen GFC datasets',
    '',
    '5. This report represents PRELIMINARY due diligence data collection and analysis',
    '',
    '6. I acknowledge that this document does NOT constitute final EUDR compliance certification',
    '',
    '',
    '⚠️ IMPORTANT LEGAL NOTICE:',
    '',
    'This declaration is made for the purpose of audit preparation only. Final EUDR compliance',
    'requires the following additional steps:',
    '',
    '  • Third-party auditor review and certification by an accredited certification body',
    '  • Verification of legal land ownership documentation (cadastral records, land titles)',
    '  • Registration of the operator in the EU EUDR Information System',
    '  • Submission of the official Due Diligence Statement (DDS) via TRACES NT',
    '  • Customs clearance approval by EU Member State authorities',
    '',
    'Submission of this document alone to EU customs WILL BE REJECTED.',
    '',
    '',
    '',
    '________________________________          ________________________________',
    'Authorized Signature                      Date',
    '',
    '',
    `Document Prepared By: ${companyName}`,
    `Report Generated: ${new Date().toLocaleString('en-IN')}`,
    `Platform: NatureXpress EUDR Audit Preparation Tool`,
    `Reference: ${shipment.id.substring(0, 12).toUpperCase()}`,
  ].filter(Boolean);
  
  let declY = 40;
  declarationText.forEach(line => {
    if (declY > 270) {
      doc.addPage();
      declY = 30;
    }
    
    if (line.includes('DECLARE') || line.includes('IMPORTANT') || line.includes('REJECTED')) {
      doc.setFont('helvetica', 'bold');
      if (line.includes('IMPORTANT') || line.includes('REJECTED')) {
        doc.setTextColor(220, 38, 38); // Red
      }
    } else if (line.startsWith('  •')) {
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(0, 0, 0);
    } else if (line.startsWith('Company') || line.startsWith('GSTIN') || line.startsWith('EU Operator')) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
    }
    
    const lines = doc.splitTextToSize(line, 170);
    lines.forEach((textLine: string) => {
      doc.text(textLine, 20, declY);
      declY += 5;
    });
  });
  
  // ==================== PAGE 5: RISK MITIGATION (IF NEEDED) ====================
  if (riskCount > 0) {
    doc.addPage();
    
    // Page Header
    doc.setFillColor(220, 38, 38); // Red for risk
    doc.rect(0, 0, 210, 25, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Risk Mitigation Plan - Action Required', 105, 15, { align: 'center' });
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    
    let riskY = 40;
    
    doc.text(`⚠️ ${riskCount} FARMER(S) FLAGGED WITH DEFORESTATION RISK`, 20, riskY);
    
    riskY += 10;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Satellite analysis detected potential forest cover loss in the following locations:', 20, riskY);
    
    riskY += 10;
    
    // List risk farmers
    const riskFarmers = farmers.filter(f => f.satellite_status === 'risk');
    
    riskFarmers.forEach((farmer, index) => {
      if (riskY > 260) {
        doc.addPage();
        riskY = 30;
      }
      
      doc.setFont('helvetica', 'bold');
      doc.text(`${index + 1}. ${farmer.farmer_name}`, 25, riskY);
      riskY += 5;
      
      doc.setFont('helvetica', 'normal');
      doc.text(`   Location: ${farmer.village}, ${farmer.district}`, 25, riskY);
      riskY += 5;
      doc.text(`   GPS: ${farmer.gps_latitude.toFixed(6)}, ${farmer.gps_longitude.toFixed(6)}`, 25, riskY);
      riskY += 5;
      doc.text(`   Land Area: ${farmer.land_area_hectares.toFixed(2)} ha`, 25, riskY);
      riskY += 8;
    });
    
    riskY += 5;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('REQUIRED ACTIONS:', 20, riskY);
    
    riskY += 10;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    const actions = [
      '1. IMMEDIATE: Conduct field verification visit to flagged locations',
      '   - Document current land use with photographs',
      '   - Interview farmers about land use history',
      '   - Collect evidence of land use before Dec 31, 2020',
      '',
      '2. DOCUMENTATION: Obtain proof of no deforestation',
      '   - Historical land records (pre-2020)',
      '   - Previous crop yield records',
      '   - Aerial/drone imagery if available',
      '   - Witness statements from local authorities',
      '',
      '3. EXPERT REVIEW: Engage third-party auditor',
      '   - Commission professional deforestation assessment',
      '   - Obtain certification of compliance or non-compliance',
      '   - Document remediation plan if non-compliant',
      '',
      '4. DECISION:',
      '   Option A: If compliant - Obtain auditor certification and proceed',
      '   Option B: If non-compliant - Exclude from shipment or delay until resolved',
      '',
      '⚠️ WARNING: Shipping products from non-compliant areas will result in:',
      '   • Shipment rejection at EU customs',
      '   • Financial penalties under EUDR Article 23',
      '   • Potential ban from EU market',
      '',
      'Timeline: Complete verification within 30 days before shipment date.',
    ];
    
    actions.forEach(action => {
      if (riskY > 270) {
        doc.addPage();
        riskY = 30;
      }
      
      if (action.includes('WARNING') || action.includes('rejection')) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(220, 38, 38);
      } else if (action.startsWith('   ')) {
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(0, 0, 0);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
      }
      
      const lines = doc.splitTextToSize(action, 170);
      lines.forEach((line: string) => {
        doc.text(line, 25, riskY);
        riskY += 5;
      });
    });
  }
  
  // ==================== FOOTER ON ALL PAGES ====================
  const pageCount = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // ✅ CRITICAL: Draft watermark on every page
    doc.setTextColor(220, 38, 38); // Red
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text(
      '⚠️ DRAFT DOCUMENT - Not Valid for EU Submission Without Certified Auditor Approval',
      105,
      290,
      { align: 'center' }
    );
    
    // Company details in footer
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    
    if (companyDetails?.address) {
      doc.text(
        `${companyName} | ${companyDetails.phone || ''} | Page ${i} of ${pageCount}`,
        105,
        285,
        { align: 'center' }
      );
    } else {
      doc.text(
        `${companyName} | Page ${i} of ${pageCount} | Audit Prep by NatureXpress`,
        105,
        285,
        { align: 'center' }
      );
    }
  }
  
  return doc.output('blob');
}

// ==================== INVOICE GENERATOR ====================
export interface InvoiceData {
  invoiceNumber: string;
  invoiceDate: string;
  companyName: string;
  companyAddress?: string;
  companyGSTIN?: string;
  companyPhone?: string;
  companyEmail: string;
  
  shipmentName: string;
  shipmentReference: string;
  farmerCount: number;
  landArea: number;
  
  amount: number;
  gst: number;
  total: number;
  paymentId: string;
  paymentDate: string;
  paymentMethod: string;
}

export function generateInvoicePDF(data: InvoiceData): Blob {
  const doc = new jsPDF();
  
  const primaryColor: [number, number, number] = [22, 163, 74];
  const grayColor: [number, number, number] = [100, 116, 139];
  
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.text(data.companyName, 15, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('EUDR Compliance Solutions', 15, 28);
  
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', 150, 25);
  
  doc.setTextColor(0, 0, 0);
  
  let invoiceY = 50;
  
  doc.setFillColor(245, 245, 245);
  doc.rect(15, invoiceY, 180, 35, 'F');
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To:', 20, invoiceY + 8);
  
  doc.setFont('helvetica', 'normal');
  doc.text(data.companyName, 20, invoiceY + 14);
  if (data.companyAddress) {
    const addressLines = doc.splitTextToSize(data.companyAddress, 70);
    doc.text(addressLines, 20, invoiceY + 19);
  }
  if (data.companyGSTIN) {
    doc.text(`GSTIN: ${data.companyGSTIN}`, 20, invoiceY + 28);
  }
  
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Number:', 120, invoiceY + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(data.invoiceNumber, 160, invoiceY + 8);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', 120, invoiceY + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(data.invoiceDate, 160, invoiceY + 14);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Payment ID:', 120, invoiceY + 20);
  doc.setFont('helvetica', 'normal');
  doc.text(data.paymentId.substring(0, 20), 160, invoiceY + 20);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Date:', 120, invoiceY + 26);
  doc.setFont('helvetica', 'normal');
  doc.text(data.paymentDate, 160, invoiceY + 26);
  
  invoiceY = 95;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Services Provided', 15, invoiceY);
  
  invoiceY += 5;
  
  autoTable(doc, {
    startY: invoiceY,
    head: [['Description', 'Quantity', 'Rate', 'Amount']],
    body: [
      [
        `EUDR Audit Preparation Package\n${data.shipmentName}\nRef: ${data.shipmentReference}`,
        '1',
        `₹${data.amount.toLocaleString('en-IN')}`,
        `₹${data.amount.toLocaleString('en-IN')}`
      ],
      [
        `Satellite Verification\n${data.farmerCount} farmers, ${data.landArea.toFixed(2)} hectares`,
        '1',
        'Included',
        '-'
      ],
      [
        'Professional PDF Report + TRACES XML Draft',
        '1',
        'Included',
        '-'
      ]
    ],
    theme: 'striped',
    headStyles: {
      fillColor: primaryColor,
      fontSize: 10,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 100 },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' },
      3: { cellWidth: 30, halign: 'right' },
    },
    margin: { left: 15, right: 15 },
  });
  
  invoiceY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  
  const calcX = 140;
  
  doc.setFontSize(10);
  
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', calcX, invoiceY);
  doc.text(`₹${data.amount.toLocaleString('en-IN')}`, 185, invoiceY, { align: 'right' });
  
  invoiceY += 7;
  doc.text('GST (18%):', calcX, invoiceY);
  doc.text(`₹${data.gst.toLocaleString('en-IN')}`, 185, invoiceY, { align: 'right' });
  
  invoiceY += 2;
  doc.setDrawColor(0, 0, 0);
  doc.line(calcX, invoiceY, 190, invoiceY);
  
  invoiceY += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Total Amount:', calcX, invoiceY);
  doc.text(`₹${data.total.toLocaleString('en-IN')}`, 185, invoiceY, { align: 'right' });
  
  invoiceY += 2;
  doc.line(calcX, invoiceY, 190, invoiceY);
  doc.line(calcX, invoiceY + 1, 190, invoiceY + 1);
  
  invoiceY += 10;
  doc.setFillColor(220, 252, 231);
  doc.rect(15, invoiceY, 180, 15, 'F');
  
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('✓ PAID', 20, invoiceY + 6);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text(`Payment Method: ${data.paymentMethod}`, 20, invoiceY + 11);
  doc.text(`Transaction ID: ${data.paymentId}`, 90, invoiceY + 11);
  
  invoiceY += 25;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Terms & Conditions:', 15, invoiceY);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  
  const terms = [
    '1. This is a computer-generated invoice and does not require a signature.',
    '2. All payments are non-refundable except as per our refund policy.',
    '3. For any queries, please contact support@eudr.naturexpress.in',
    '4. Invoice is valid for claiming input tax credit under GST Act.',
    '5. Services provided: Audit preparation tools and satellite data analysis only.',
  ];
  
  invoiceY += 5;
  terms.forEach(term => {
    doc.text(term, 15, invoiceY);
    invoiceY += 4;
  });
  
  doc.setFillColor(245, 245, 245);
  doc.rect(0, 270, 210, 27, 'F');
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(data.companyName, 15, 278);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Email: ${data.companyEmail} | Phone: ${data.companyPhone || 'N/A'}`, 15, 283);
  doc.text('Thank you for your business!', 15, 288);
  
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 150, 288);
  
  return doc.output('blob');
}

export function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `NX${year}${month}${random}`;
}

export function calculateInvoiceAmounts(baseAmount: number): {
  amount: number;
  gst: number;
  total: number;
} {
  const gst = Math.round(baseAmount * 0.18);
  const total = baseAmount + gst;
  
  return {
    amount: baseAmount,
    gst: gst,
    total: total,
  };
}
