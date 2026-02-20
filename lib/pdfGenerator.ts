import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Shipment, ShipmentFarmer } from '@/types';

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
  // Use brand color or default blue
const brandHex = companyDetails?.brandColor || '#1d4ed8';
const r = parseInt(brandHex.slice(1, 3), 16);
const g = parseInt(brandHex.slice(3, 5), 16);
const b = parseInt(brandHex.slice(5, 7), 16);
doc.setFillColor(r, g, b);
  doc.rect(0, 0, 210, 50, 'F');

  // Add logo or text fallback
  if (logoBase64) {
    try {
      // Place logo in top-left of header
      doc.addImage(logoBase64, 'PNG', 12, 10, 60, 18);
    } catch (imgErr) {
      // Fallback to text if image fails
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
  doc.text('EUDR Compliance Package', 15, 35);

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
  doc.text('Shipment Compliance Package', 15, currentY);
  
  currentY += 12;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  // Shipment Info Box
  doc.setFillColor(243, 244, 246);
  doc.rect(15, currentY, 180, 35, 'F');
  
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
  
  // Compliance Score - Large Visual
  const scoreY = 130;
  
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
  const boxY = 200;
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
  doc.text('Shipment Summary', 20, 250);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Product: ${shipment.product_type}`, 20, 258);
  doc.text(`Destination: ${shipment.destination_country}`, 20, 265);
  doc.text(`Total Farmers: ${shipment.farmer_count}`, 20, 272);
  doc.text(`Total Land Area: ${shipment.total_land_area.toFixed(2)} hectares`, 20, 279);
  
  // ==================== PAGE 2: FARMER DETAILS ====================
  doc.addPage();
  
  // Page Header with company branding
  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Farmer Details - Satellite Verification Results', 105, 15, { align: 'center' });
  
  // Farmer Table
  const farmerData = farmers.map((f, index) => {
    const statusSymbol = 
      f.satellite_status === 'compliant' ? '✓' :
      f.satellite_status === 'risk' ? '⚠' : '○';
    
    return [
      (index + 1).toString(),
      f.farmer_name,
      f.village || '-',
      f.district || '-',
      `${f.gps_latitude.toFixed(4)}, ${f.gps_longitude.toFixed(4)}`,
      f.land_area_hectares.toFixed(2),
      statusSymbol,
      f.satellite_status.toUpperCase()
    ];
  });
  
  autoTable(doc, {
    startY: 35,
    head: [['#', 'Farmer Name', 'Village', 'District', 'GPS Coordinates', 'Land (ha)', '', 'Status']],
    body: farmerData,
    theme: 'grid',
    headStyles: { 
      fillColor: [22, 163, 74],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: { 
      fontSize: 7,
      cellPadding: 2
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 35 },
      2: { cellWidth: 25 },
      3: { cellWidth: 25 },
      4: { cellWidth: 35, fontSize: 6 },
      5: { cellWidth: 15, halign: 'right' },
      6: { cellWidth: 8, halign: 'center', fontSize: 10 },
      7: { cellWidth: 22, halign: 'center', fontSize: 7 }
    },
    didParseCell: (data) => {
      if (data.column.index === 7 && data.row.index >= 0) {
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
      
      if (data.column.index === 6 && data.row.index >= 0) {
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
  
  // ==================== PAGE 3: COMPLIANCE CERTIFICATE ====================
  doc.addPage();
  
  // Certificate Header
  doc.setFillColor(239, 246, 255);
  doc.rect(0, 0, 210, 297, 'F');
  
  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(2);
  doc.rect(20, 30, 170, 200, 'S');
  
  doc.setLineWidth(0.5);
  doc.rect(25, 35, 160, 190, 'S');
  
  // Certificate Title
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('EUDR COMPLIANCE CERTIFICATE', 105, 60, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.setFont('helvetica', 'normal');
  doc.text('European Union Deforestation Regulation (EU) 2023/1115', 105, 70, { align: 'center' });
  
  // Certificate Body
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  
  const certText = [
    'This document certifies that the undersigned company has conducted comprehensive',
    'due diligence in accordance with EUDR Article 9 requirements. All production areas',
    `have been verified via satellite imagery analysis against the December 31, 2020 baseline.`,
    '',
    `Company: ${companyName}`,
    companyDetails?.gstin ? `GSTIN: ${companyDetails.gstin}` : '',
    `Shipment Reference: ${shipment.id.substring(0, 12).toUpperCase()}`,
    `Product: ${shipment.product_type}`,
    `Destination: ${shipment.destination_country}`,
    '',
    `Total Suppliers Verified: ${farmers.length}`,
    `Production Area: ${shipment.total_land_area.toFixed(2)} hectares`,
    `Satellite Verification Rate: ${complianceRate}%`,
    '',
    `Compliance Status: ${riskCount === 0 ? 'FULLY COMPLIANT' : 'RISK MITIGATION REQUIRED'}`,
    '',
    'All geolocation data has been cross-referenced with Copernicus Sentinel-2 satellite',
    'imagery. No evidence of deforestation or forest degradation has been detected in',
    `compliant areas since the EUDR baseline date.`,
  ].filter(Boolean);
  
  let certY = 90;
  certText.forEach(line => {
    if (line.startsWith('Company:') || line.startsWith('GSTIN:') || line.startsWith('Shipment') || 
        line.startsWith('Total') || line.startsWith('Compliance')) {
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setFont('helvetica', 'normal');
    }
    doc.text(line, 105, certY, { align: 'center', maxWidth: 150 });
    certY += 6;
  });
  
  // Signature Section
  const signY = 200;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(40, signY, 90, signY);
  doc.line(120, signY, 170, signY);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Authorized Signature', 65, signY + 5, { align: 'center' });
  doc.text('Date', 145, signY + 5, { align: 'center' });
  
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Generated by NatureXpress EUDR Compliance Platform', 105, signY + 15, { align: 'center' });
  doc.text(new Date().toLocaleString(), 105, signY + 20, { align: 'center' });
  
  // ==================== FOOTER ON ALL PAGES ====================
  const pageCount = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    
    // Company details in footer
    if (companyDetails?.address) {
      doc.text(
        `${companyName} | ${companyDetails.phone || ''} | Page ${i} of ${pageCount}`,
        105,
        285,
        { align: 'center' }
      );
    } else {
      doc.text(
        `${companyName} | Page ${i} of ${pageCount} | Generated by NatureXpress`,
        105,
        285,
        { align: 'center' }
      );
    }
  }
  
  return doc.output('blob');
}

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
        `EUDR Compliance Package\n${data.shipmentName}\nRef: ${data.shipmentReference}`,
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
        'Professional PDF Report + TRACES XML',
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
  
  invoiceY = (doc as any).lastAutoTable.finalY + 10;
  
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