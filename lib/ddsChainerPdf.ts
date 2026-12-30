// lib/ddsChainerPdf.ts
// Generates two European-grade PDFs inside the browser:
// 1. Per-Split Buyer / Broker Handoff Sheet (zero-leak privacy mode: masks sibling buyers & verification code)
// 2. Full 5-Year Master Re-Export Audit Ledger (NVWA / FPS Health archival format)

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import {
  maskVerificationCode,
  type EvaluatedSplit,
  type ReExportLedgerReport,
} from './ddsChainerEngine';
import { CURRENT_RULE_VERSION } from './reExportRulesEngine';

async function sha256Short(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16)
      .toUpperCase();
  }
  return 'LOCAL-LEDGER';
}

/** Per-Split Buyer / Customs Broker Handoff PDF (zero-leak privacy: never reveals sibling buyers) */
export async function downloadSingleSplitHandoffPdf(
  report: ReExportLedgerReport,
  ev: EvaluatedSplit
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const hash = await sha256Short(`${report.summaryHashInput}|${ev.split.id}`);
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

  // Header
  doc.setFillColor(13, 20, 17); // Trading-desk ink
  doc.rect(0, 0, w, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('EUDR Shipment Allocation & Customs Code Sheet', 14, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Zero-Leak Buyer Handoff · Rule Version ${CURRENT_RULE_VERSION} · ${ts}`, 14, 21);
  doc.text(`Invoice: ${ev.split.invoiceNo}   |   Chain Hash (SHA-256): ${hash}`, 14, 27);

  try {
    const qr = await QRCode.toDataURL('https://eudr.naturexpress.in/re-export', {
      margin: 1,
      width: 140,
      color: { dark: '#0d1411', light: '#ffffff' },
    });
    doc.addImage(qr, 'PNG', w - 34, 5, 22, 22);
  } catch {
    // non-fatal
  }

  // Customs Decision Banner
  const isBlocked = ev.status === 'blocked';
  const color: [number, number, number] = isBlocked ? [190, 18, 60] : [15, 76, 58];
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(...color);
  doc.roundedRect(14, 42, w - 28, 26, 2.5, 2.5, 'FD');

  doc.setTextColor(...color);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(ev.decision.code, 20, 55);
  doc.setFontSize(11);
  doc.text(ev.decision.title, 62, 52);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const refDisplay =
    ev.decision.referenceRequired === 'DDS_REFERENCE' ||
    ev.decision.referenceRequired === 'CONVENTIONAL_OR_SUPPLIER_REF'
      ? ev.split.upstreamRefOverride || report.master.referenceNumber
      : ev.decision.referenceRequired === 'CONVENTIONAL_99EU'
        ? ev.decision.conventionalRef || '99EU9999999999'
        : 'None required on export declaration';
  doc.text(`Declaration Reference: ${refDisplay}`, 62, 59);
  doc.text(`Verification Token (Masked): ${maskVerificationCode(report.master.verificationNumber)}`, 62, 64);

  autoTable(doc, {
    startY: 75,
    head: [['Shipment Field', 'Value']],
    body: [
      ['Buyer / Consignee', ev.split.buyerName],
      ['Buyer EORI', ev.split.buyerEori || 'Not provided'],
      ['Destination Country', ev.split.destinationCountry],
      ['Customs Procedure', ev.split.procedure.replace(/_/g, ' ').toUpperCase()],
      ['Commodity / HS Code', `${report.master.commodity} (${report.master.hsCode})`],
      ['Allocated Quantity', `${ev.split.allocatedKg.toLocaleString('en-US', { minimumFractionDigits: 3 })} kg (${ev.shareOfMasterPct.toFixed(2)}% of lot)`],
      ['Net Output Quantity', `${ev.netOutputKg.toLocaleString('en-US', { minimumFractionDigits: 3 })} kg`],
      ['Parent Lot Reference', `${report.master.lotCode} (sibling buyers hidden for privacy)`],
      ['Origin Country', report.master.originCountry],
      ['Shipment Date', ev.split.shipmentDate || 'TBD'],
    ],
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: { 0: { cellWidth: 58, fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  const y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 150) + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(13, 20, 17);
  doc.text('Regulatory Rationale & Record-Keeping Note', 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const splitExpl = doc.splitTextToSize(`${ev.decision.explanation} ${ev.decision.recordKeepingNote}`, w - 28);
  doc.text(splitExpl, 14, y + 6);

  const footerY = doc.internal.pageSize.getHeight() - 16;
  doc.setDrawColor(229, 228, 222);
  doc.line(14, footerY - 3, w - 14, footerY - 3);
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated by NatureXpress Re-Export Desk (https://eudr.naturexpress.in/re-export) · SHA-256: ${hash}`, 14, footerY + 1);
  doc.text(ev.decision.verificationCaveat, 14, footerY + 5);

  doc.save(`eudr-broker-sheet-${ev.split.invoiceNo}.pdf`);
}

/** Full 5-Year Master Re-Export Audit Ledger PDF (NVWA / FPS Health archival format) */
export async function downloadMasterLedgerPdf(report: ReExportLedgerReport): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const hash = await sha256Short(report.summaryHashInput);
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

  doc.setFillColor(15, 76, 58);
  doc.rect(0, 0, w, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('EUDR Re-Export Master Allocation Ledger (5-Year Archive)', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 231, 222);
  doc.text(
    `Lot: ${report.master.lotCode}  |  Upstream Ref: ${report.master.referenceNumber}  |  HS: ${report.master.hsCode}  |  SHA-256: ${hash}  |  ${ts}`,
    14,
    20
  );

  // Summary strip
  doc.setTextColor(13, 20, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `Declared: ${report.declaredKg.toLocaleString()} kg   |   Allocated: ${report.allocatedKg.toLocaleString()} kg (${report.utilizationPct}%)   |   Remaining: ${report.remainingKg.toLocaleString()} kg   |   Mass Balance: ${report.massBalanceValid ? 'RECONCILED' : 'BLOCKED — OVER-ALLOCATED'}`,
    14,
    36
  );

  autoTable(doc, {
    startY: 42,
    head: [['Invoice', 'Buyer', 'Dest.', 'Procedure', 'TARIC Code', 'Ref Required', 'Allocated (kg)', 'Share %', 'Status']],
    body: report.evaluatedSplits.map((ev) => [
      ev.split.invoiceNo,
      ev.split.buyerName.slice(0, 28),
      ev.split.destinationCountry,
      ev.split.procedure.replace(/_/g, ' '),
      ev.decision.code,
      ev.decision.referenceRequired === 'NONE'
        ? 'NONE'
        : ev.decision.referenceRequired === 'CONVENTIONAL_99EU'
          ? '99EU9999999999'
          : ev.split.upstreamRefOverride || report.master.referenceNumber,
      ev.split.allocatedKg.toLocaleString('en-US', { minimumFractionDigits: 1 }),
      `${ev.shareOfMasterPct.toFixed(2)}%`,
      ev.status.toUpperCase(),
    ]),
    headStyles: { fillColor: [13, 20, 17], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [247, 247, 244] },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        const val = String(data.cell.raw);
        if (val === 'BLOCKED') data.cell.styles.textColor = [190, 18, 60];
        else if (val === 'WARNING') data.cell.styles.textColor = [180, 83, 9];
        else data.cell.styles.textColor = [15, 76, 58];
      }
    },
    margin: { left: 14, right: 14 },
  });

  const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `NatureXpress Re-Export Desk · Rule Version ${CURRENT_RULE_VERSION} · Verify every code against live EU TARIC measures before customs filing · Page ${p}/${totalPages}`,
      14,
      h - 8
    );
  }

  doc.save(`eudr-master-ledger-${report.master.lotCode}.pdf`);
}
