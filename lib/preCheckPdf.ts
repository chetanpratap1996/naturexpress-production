// lib/preCheckPdf.ts
// Generates an audit-grade, client-ready EUDR Geospatial & Due Diligence Pre-Check PDF
// directly inside the browser (zero server upload, zero login).

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { computeCentroid, type PreCheckPlot, type PreCheckReport } from './eudrPreCheckEngine';

export async function downloadPreCheckPdf(
  plots: PreCheckPlot[],
  report: PreCheckReport,
  options?: { checksum?: string }
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const reportId = `NX-PRE-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const generatedAt = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const checksum = options?.checksum || 'LOCAL-INPUT';

  // Header band
  doc.setFillColor(15, 76, 58); // #0f4c3a
  doc.rect(0, 0, pageWidth, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.text('EUDR Geospatial & Due Diligence Pre-Check', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(214, 231, 222);
  doc.text(`EU Regulation (EU) 2023/1115  |  Commodity: ${report.commodity.toUpperCase()}  |  NOT A LEGAL COMPLIANCE CERTIFICATE`, 14, 21);
  doc.text(`Assessment ID: ${reportId}  |  Input SHA-256: ${checksum}  |  ${generatedAt}`, 14, 28);

  // QR Code in header
  try {
    const qrDataUrl = await QRCode.toDataURL('https://eudr.naturexpress.in/check', {
      margin: 1,
      width: 140,
      color: { dark: '#0f4c3a', light: '#ffffff' },
    });
    doc.addImage(qrDataUrl, 'PNG', pageWidth - 36, 6, 24, 24);
  } catch {
    // non-fatal
  }

  // 3 Independent Score Cards (never blend geometry, regulatory & deforestation)
  const cardGap = 4;
  const cardW = (pageWidth - 28 - cardGap * 2) / 3;
  report.independentScores.forEach((sc, i) => {
    const x = 14 + i * (cardW + cardGap);
    const color: [number, number, number] =
      sc.status === 'pass'
        ? [15, 76, 58]
        : sc.status === 'review'
          ? [180, 83, 9]
          : [190, 18, 60];
    doc.setFillColor(247, 247, 244);
    doc.setDrawColor(229, 228, 222);
    doc.roundedRect(x, 43, cardW, 24, 2.5, 2.5, 'FD');

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(sc.label.toUpperCase(), x + 4, 49);

    doc.setTextColor(...color);
    doc.setFontSize(17);
    doc.text(`${sc.score}/100`, x + 4, 58);

    doc.setFontSize(7);
    doc.text(sc.status.toUpperCase(), x + cardW - 4, 58, { align: 'right' });

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text(sc.note.slice(0, 38), x + 4, 64);
  });

  // Environmental Screening Status Banner
  const envColor: [number, number, number] =
    report.environmentalStatus === 'clear_live'
      ? [15, 76, 58]
      : report.environmentalStatus === 'protected_area' || report.environmentalStatus === 'alert'
        ? [190, 18, 60]
        : [146, 64, 14];
  doc.setFillColor(250, 250, 248);
  doc.setDrawColor(229, 228, 222);
  doc.roundedRect(14, 71, pageWidth - 28, 12, 2, 2, 'FD');
  doc.setTextColor(...envColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Dec 31, 2020 Forest-Cover Screening: ${report.environmentalLabel}`, 18, 78.5);

  let cursorY = 89;

  // Hard Blockers (if any)
  if (report.hardBlockers.length > 0) {
    doc.setTextColor(190, 18, 60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Hard Blockers Preventing Submission', 14, cursorY);
    cursorY += 4;
    autoTable(doc, {
      startY: cursorY,
      head: [['Blocking Condition']],
      body: report.hardBlockers.map((b) => [b]),
      headStyles: { fillColor: [190, 18, 60], textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: [136, 19, 55] },
      margin: { left: 14, right: 14 },
    });
    cursorY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY) + 8;
  }

  // Plot Inventory Table
  doc.setTextColor(13, 20, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. Plot-by-Plot Geolocation Summary', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['#', 'Plot Name', 'Type', 'Centroid (Lat, Lng)', 'Decimals', 'Area (ha)', 'Env. Screen', 'Status']],
    body: plots.map((p, idx) => {
      const c = computeCentroid(p.geometry);
      const satLabel = !p.satellite
        ? 'Not Checked'
        : p.satellite.protectedAreaFlagged
          ? 'WDPA FLAG'
          : p.satellite.status === 'alert'
            ? 'ALERT'
            : p.satellite.status === 'clear'
              ? 'Sentinel Clear'
              : 'WDPA Clear';
      return [
        String(idx + 1),
        p.name.slice(0, 26),
        p.geometry.type,
        `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`,
        String(p.rawMinDecimals),
        p.areaHa > 0 ? p.areaHa.toFixed(2) : '—',
        satLabel,
        (report.plotStatuses[idx] || 'ready').toUpperCase(),
      ];
    }),
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [250, 250, 248] },
    margin: { left: 14, right: 14 },
  });

  cursorY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 30) + 8;

  // Detailed Findings
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(13, 20, 17);
  doc.text('2. Polygon Error & Remediation Findings', 14, cursorY);

  if (report.issues.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 76, 58);
    doc.text(
      'Zero structural, precision, or EU TRACES NT V4 pre-flight errors detected. Complete evidence checklist below before DDS filing.',
      14,
      cursorY + 6
    );
    cursorY += 12;
  } else {
    autoTable(doc, {
      startY: cursorY + 3,
      head: [['Severity', 'Plot', 'Issue', 'Rule Ref', 'Details']],
      body: report.issues.map((i) => [
        i.severity.toUpperCase(),
        i.plotName.slice(0, 22),
        i.title,
        i.regulationRef || 'EUDR Art. 9',
        i.message,
      ]),
      headStyles: { fillColor: [13, 20, 17], textColor: 255, fontSize: 7.5 },
      bodyStyles: { fontSize: 7.2, textColor: [30, 41, 59] },
      columnStyles: {
        0: { cellWidth: 16 },
        1: { cellWidth: 26 },
        2: { cellWidth: 34 },
        3: { cellWidth: 28 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          const val = String(data.cell.raw);
          if (val === 'ERROR') data.cell.styles.textColor = [190, 18, 60];
          else if (val === 'WARNING') data.cell.styles.textColor = [180, 83, 9];
          else data.cell.styles.textColor = [15, 76, 58];
        }
      },
      margin: { left: 14, right: 14 },
    });
    cursorY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 25) + 8;
  }

  // Missing Evidence Checklist
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(13, 20, 17);
  doc.text('3. Missing Evidence & DDS Readiness Checklist', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['Evidence Item', 'Status', 'Assessment Note']],
    body: report.evidenceChecklist.map((c) => [c.label, c.status.toUpperCase(), c.detail]),
    headStyles: { fillColor: [15, 76, 58], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7.3, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [250, 250, 248] },
    margin: { left: 14, right: 14 },
  });

  cursorY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 25) + 8;

  // Dataset Provenance & Limitations
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(13, 20, 17);
  doc.text('4. Dataset Provenance, Limitations & Reviewer Sign-Off', 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 3,
    head: [['Layer / Check', 'Source / Reference', 'Key Limitation']],
    body: [
      ['Geometry & Topology', 'NatureXpress Pre-Check Engine (RFC 7946 / TRACES NT V4)', 'Checks format & topology only — does not verify real-world parcel ownership.'],
      ['Coordinate Precision', 'Raw input fractional digit counter (EPSG:4326)', '6 decimal digits is format precision (~0.11 m grid), NOT proof of GPS accuracy.'],
      ['Protected Areas', 'WDPA Core Reserve Bounding Screening', 'Heuristic pre-screen only; verify official PostGIS/WDPA boundaries for legal filing.'],
      ['Dec 2020 Forest Cover', 'Sentinel-2 / Sentinel-1 SAR (when live credentials active)', 'A valid polygon or point alone cannot prove deforestation-free status.'],
    ],
    headStyles: { fillColor: [71, 85, 105], textColor: 255, fontSize: 7.2 },
    bodyStyles: { fontSize: 7, textColor: [51, 65, 85] },
    margin: { left: 14, right: 14 },
  });

  const signY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? cursorY + 25) + 10;
  if (signY < doc.internal.pageSize.getHeight() - 30) {
    doc.setDrawColor(203, 213, 225);
    doc.line(14, signY + 8, 95, signY + 8);
    doc.line(110, signY + 8, pageWidth - 14, signY + 8);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Reviewer Name / Role', 14, signY + 12);
    doc.text('Date & Signature', 110, signY + 12);
  }

  // Footer disclaimer on every page
  const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(229, 228, 222);
    doc.line(14, h - 16, pageWidth - 14, h - 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `NatureXpress EUDR Free Pre-Check (https://eudr.naturexpress.in/check) · Assessment ID: ${reportId} · SHA-256: ${checksum}`,
      14,
      h - 11
    );
    doc.text(
      'Independent technical pre-check only — not legal advice, not an EU service, and not a certification of EUDR compliance.',
      14,
      h - 7
    );
    doc.text(`Page ${p}/${totalPages}`, pageWidth - 26, h - 11);
  }

  doc.save(`eudr-precheck-${report.commodity}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
