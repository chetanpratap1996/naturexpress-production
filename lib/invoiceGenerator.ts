import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface InvoiceData {
  invoiceNumber: string;
  invoiceDate: string;
  companyName: string;
  companyAddress?: string;
  companyGSTIN?: string;
  companyPhone?: string;
  companyEmail: string;
  brandColor?: string;
  
  // Shipment details
  shipmentName: string;
  shipmentReference: string;
  farmerCount: number;
  landArea: number;
  
  // Payment details
  amount: number;
  gst: number;
  total: number;
  paymentId: string;
  paymentDate: string;
  paymentMethod: string;
}

export async function generateInvoicePDF(data: InvoiceData): Promise<Blob> {
  const doc = new jsPDF();
  
  // Colors
  const primaryColor: [number, number, number] = [22, 163, 74]; // Green
  const grayColor: [number, number, number] = [100, 116, 139];
  
  // Header with company branding
  const brandHex = data.brandColor || '#1d4ed8';
const r = parseInt(brandHex.slice(1, 3), 16);
const g = parseInt(brandHex.slice(3, 5), 16);
const b = parseInt(brandHex.slice(5, 7), 16);
doc.setFillColor(r, g, b);
  doc.rect(0, 0, 210, 40, 'F');
  
  // Try to add NatureXpress logo
  let invoiceLogoBase64: string | null = null;
  try {
    const { imageUrlToBase64 } = await import('./imageUtils');
    invoiceLogoBase64 = await imageUrlToBase64(
      '/images/naturexpress logo 200-60.png'
    );
  } catch (err) {
    console.warn('Logo not loaded for invoice');
  }

  if (invoiceLogoBase64) {
    try {
      doc.addImage(invoiceLogoBase64, 'PNG', 12, 8, 55, 16);
    } catch (imgErr) {
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('NatureXpress', 15, 20);
    }
  } else {
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('NatureXpress', 15, 20);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('EUDR Compliance Solutions', 15, 28);
  
  // Invoice title
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', 150, 25);
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  
  // Invoice details box
  let yPos = 50;
  
  doc.setFillColor(245, 245, 245);
  doc.rect(15, yPos, 180, 35, 'F');
  
  // Left side - Company details
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To:', 20, yPos + 8);
  
  doc.setFont('helvetica', 'normal');
  doc.text(data.companyName, 20, yPos + 14);
  if (data.companyAddress) {
    const addressLines = doc.splitTextToSize(data.companyAddress, 70);
    doc.text(addressLines, 20, yPos + 19);
  }
  if (data.companyGSTIN) {
    doc.text(`GSTIN: ${data.companyGSTIN}`, 20, yPos + 28);
  }
  
  // Right side - Invoice details
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Number:', 120, yPos + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(data.invoiceNumber, 160, yPos + 8);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', 120, yPos + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(data.invoiceDate, 160, yPos + 14);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Payment ID:', 120, yPos + 20);
  doc.setFont('helvetica', 'normal');
  doc.text(data.paymentId.substring(0, 20), 160, yPos + 20);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Payment Date:', 120, yPos + 26);
  doc.setFont('helvetica', 'normal');
  doc.text(data.paymentDate, 160, yPos + 26);
  
  // Service details section
  yPos = 95;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Services Provided', 15, yPos);
  
  yPos += 5;
  
  // Service table
  autoTable(doc, {
    startY: yPos,
    head: [['Description', 'Quantity', 'Rate', 'Amount']],
    body: [
      [
        `EUDR Compliance Package\n${data.shipmentName}\nRef: ${data.shipmentReference}`,
        '1',
        `Rs. ${data.amount.toLocaleString('en-IN')}`,
        `Rs. ${data.amount.toLocaleString('en-IN')}`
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
  
  // Calculation section
  yPos = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  
  const calcX = 140;
  
  doc.setFontSize(10);
  
  // Subtotal
  doc.setFont('helvetica', 'normal');
  doc.text('Subtotal:', calcX, yPos);
  doc.text(`Rs. ${data.amount.toLocaleString('en-IN')}`, 185, yPos, { align: 'right' });
  
  // GST
  yPos += 7;
  doc.text('GST (18%):', calcX, yPos);
  doc.text(`Rs. ${data.gst.toLocaleString('en-IN')}`, 185, yPos, { align: 'right' });
  
  // Total line
  yPos += 2;
  doc.setDrawColor(0, 0, 0);
  doc.line(calcX, yPos, 190, yPos);
  
  // Total amount
  yPos += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Total Amount:', calcX, yPos);
  doc.text(`Rs. ${data.total.toLocaleString('en-IN')}`, 185, yPos, { align: 'right' });
  
  yPos += 2;
  doc.line(calcX, yPos, 190, yPos);
  doc.line(calcX, yPos + 1, 190, yPos + 1);
  
  // Payment status
  yPos += 10;
  doc.setFillColor(220, 252, 231);
  doc.rect(15, yPos, 180, 15, 'F');
  
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('✓ PAID', 20, yPos + 6);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text(`Payment Method: ${data.paymentMethod}`, 20, yPos + 11);
  doc.text(`Transaction ID: ${data.paymentId}`, 90, yPos + 11);
  
  // Terms and conditions
  yPos += 25;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Terms & Conditions:', 15, yPos);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  
  const terms = [
    '1. This is a computer-generated invoice and does not require a signature.',
    '2. All payments are non-refundable except as per our refund policy.',
    '3. For any queries, please contact support@eudr.naturexpress.in',
    '4. Invoice is valid for claiming input tax credit under GST Act.',
  ];
  
  yPos += 5;
  terms.forEach(term => {
    doc.text(term, 15, yPos);
    yPos += 4;
  });
  
  // Footer
  doc.setFillColor(245, 245, 245);
  doc.rect(0, 270, 210, 27, 'F');
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('NatureXpress', 15, 278);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Email: support@eudr.naturexpress.in | Web: www.eudr.naturexpress.in', 15, 283);
  doc.text('Thank you for your business!', 15, 288);
  
  doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 150, 288);
  
  return doc.output('blob');
}

// Generate invoice number
export function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `NX${year}${month}${random}`;
}

// Calculate GST and total
export function calculateInvoiceAmounts(baseAmount: number): {
  amount: number;
  gst: number;
  total: number;
} {
  const gst = Math.round(baseAmount * 0.18); // 18% GST
  const total = baseAmount + gst;
  
  return {
    amount: baseAmount,
    gst: gst,
    total: total,
  };
}