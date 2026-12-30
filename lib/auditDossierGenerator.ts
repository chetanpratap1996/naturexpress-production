// lib/auditDossierGenerator.ts — Tamper-Evident SHA-256 Checksum & Official EUDR Audit Dossier PDF

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PortSimulationReport } from './eudrVerificationEngine';
import { evaluateYieldPlausibility } from './yieldPlausibility';
import { buildPassportAttribution } from './passportAttribution';

export async function computeAuditSha256(payload: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'sha256-unavailable';
}

export interface AuditDossierInput {
  referenceNumber: string;
  hsCode: string;
  netMassKg: number;
  exporterName: string;
  exporterLocation: string;
  exporterEori?: string | null;
  buyerName: string;
  buyerCountry: string;
  createdAt: string;
  sha256Hash: string;
  simulation: PortSimulationReport;
  isWhiteLabel?: boolean;
  isDemoPreview?: boolean;
  farmers: Array<{
    farmer_name: string;
    village?: string | null;
    district?: string | null;
    state?: string | null;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    satellite_status: string;
    notes?: string | null;
    geometry_geojson?: { type: string } | null;
    satellite_evidence?: {
      sarVhDeltaDb?: number | null;
      falsePositiveMitigated?: boolean;
      mitigationReason?: string;
      agroforestryLikely?: boolean;
      ndvi2020?: number | null;
      ndviCurrent?: number | null;
      protectedAreaOverlap?: {
        flagged?: boolean;
        zoneName?: string;
        source?: 'postgis_wdpa' | 'heuristic_bbox';
      };
      staticSnapshot?: {
        imageDataUrl?: string;
        sceneId?: string;
        acquisitionDate?: string;
        cloudCoverPct?: number | null;
        source?: string;
        capturedAt?: string;
      };
    } | null;
  }>;
}

export function downloadAuditDossierPDF(input: AuditDossierInput) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('EUDR COMPLIANCE AUDIT DOSSIER & CHA SUMMARY', 14, 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `EU Regulation (EU) 2023/1115  |  Ref: ${input.referenceNumber}  |  Generated: ${new Date(input.createdAt).toLocaleDateString('en-GB')}`,
    14,
    23
  );
  doc.text(`Tamper-Evident SHA-256: ${input.sha256Hash}`, 14, 29);

  // Key Shipment & CHA Metadata
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Shipment & Customs (CHA) Summary', 14, 44);

  const totalAreaHa = input.farmers.reduce((sum, f) => sum + (Number(f.land_area_hectares) || 0), 0);
  const yieldCheck = evaluateYieldPlausibility({
    hsCode: input.hsCode,
    claimedNetWeightKg: input.netMassKg,
    totalPlotAreaHa: totalAreaHa,
  });

  autoTable(doc, {
    startY: 47,
    theme: 'grid',
    margin: { bottom: 22 },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    body: [
      ['Exporter / Supplier', `${input.exporterName} (${input.exporterLocation})`, 'EU Buyer / Operator', `${input.buyerName} (${input.buyerCountry})`],
      ['HS / CN Code', input.hsCode, 'Net Mass (kg)', `${input.netMassKg.toLocaleString()} kg`],
      ['Origin Risk Tier', `${input.simulation.countryTier} Risk${input.simulation.article13Eligible ? ' (Art. 13 Simplified)' : ' (Full Art. 10 DD)'}`, 'Port Readiness', `${input.simulation.score}% — ${input.simulation.readyForPort ? 'READY' : 'REVIEW'}`],
      ['Yield Plausibility', `${yieldCheck.impliedKgPerHa !== null ? `${yieldCheck.impliedKgPerHa.toLocaleString()} kg/ha` : 'N/A'} (${yieldCheck.status.toUpperCase()})`, '5-Yr Retention', 'Active (EU Art. 12)'],
      ['Exporter EORI', input.exporterEori || 'N/A (Non-EU Exporter Handoff)', 'Total Plot Area', `${totalAreaHa.toFixed(2)} ha (${input.farmers.length} plots)`],
    ],
  });

  const afterMetaY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;

  // 6-Gate Verification Table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. 6-Gate EUDR Verification Verdict', 14, afterMetaY + 8);

  autoTable(doc, {
    startY: afterMetaY + 11,
    theme: 'striped',
    margin: { bottom: 22 },
    styles: { fontSize: 8, cellPadding: 2 },
    head: [['Compliance Gate', 'Status', 'Verification Detail']],
    body: input.simulation.gates.map((g) => [
      g.label,
      g.passed ? 'PASS' : g.severity.toUpperCase(),
      g.detail,
    ]),
  });

  const afterGatesY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 145;

  // Plot-Level Traceability Table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`3. Verified Production Plots (${input.farmers.length})`, 14, afterGatesY + 8);

  autoTable(doc, {
    startY: afterGatesY + 11,
    theme: 'striped',
    margin: { bottom: 22 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    head: [['Producer / Plot', 'Location', 'Coordinates (WGS 84)', 'Area (ha)', 'Geometry', 'Multi-Sensor Verification']],
    body: input.farmers.map((f) => {
      const ev = f.satellite_evidence;
      const overrideMatch = f.notes?.match(/\[SHADE_OVERRIDE:([^\]]+)\]\s*([^\n]*)/);
      const overrideNote = overrideMatch ? ` | Override: ${overrideMatch[1].split('|')[0]}` : '';
      const sensorNote = (ev
        ? `${f.satellite_status}${ev.falsePositiveMitigated ? ' (SAR-Verified Shade)' : ''}${
            typeof ev.ndvi2020 === 'number' && typeof ev.ndviCurrent === 'number'
              ? ` | NDVI ${ev.ndvi2020.toFixed(2)} -> ${ev.ndviCurrent.toFixed(2)}`
              : ''
          }${typeof ev.sarVhDeltaDb === 'number' ? ` | SAR ${ev.sarVhDeltaDb > 0 ? '+' : ''}${ev.sarVhDeltaDb}dB` : ''}`
        : f.satellite_status) + overrideNote;
      return [
        f.farmer_name,
        [f.village, f.district, f.state].filter(Boolean).join(', ') || 'India',
        `${Number(f.gps_latitude).toFixed(6)}, ${Number(f.gps_longitude).toFixed(6)}`,
        Number(f.land_area_hectares || 0).toFixed(2),
        f.geometry_geojson?.type === 'Polygon' ? 'Polygon' : 'Point',
        sensorNote,
      ];
    }),
  });

  // Section 4: Shade-Agroforestry Visual Verification Pack (embedded Sentinel-2 snapshot + scene ID + date)
  const snapshotPlots = input.farmers.filter(
    (f) => f.satellite_evidence?.staticSnapshot?.imageDataUrl || f.satellite_evidence?.staticSnapshot?.sceneId
  );

  if (snapshotPlots.length > 0) {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('4. SHADE-AGROFORESTRY SATELLITE VERIFICATION PACK', 14, 14);

    let y = 30;
    const perRow = 2;
    const cardW = 88;
    const cardH = 82;

    snapshotPlots.slice(0, 12).forEach((f, idx) => {
      const col = idx % perRow;
      if (idx > 0 && col === 0) y += cardH + 6;
      if (y + cardH > 270) {
        doc.addPage();
        y = 18;
      }

      const x = 14 + col * (cardW + 6);
      const ev = f.satellite_evidence;
      const snap = ev?.staticSnapshot;

      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(x, y, cardW, cardH, 2, 2, 'FD');

      if (snap?.imageDataUrl?.startsWith('data:image/png;base64,')) {
        try {
          doc.addImage(snap.imageDataUrl, 'PNG', x + 3, y + 3, cardW - 6, 44);
        } catch {
          doc.setTextColor(100, 116, 139);
          doc.setFontSize(7.5);
          doc.text('Snapshot render unavailable', x + 8, y + 25);
        }
      } else {
        doc.setFillColor(226, 232, 240);
        doc.rect(x + 3, y + 3, cardW - 6, 44, 'F');
        doc.setTextColor(71, 85, 105);
        doc.setFontSize(7.5);
        doc.text('Metadata-only (PNG not cached)', x + 12, y + 25);
      }

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.text(f.farmer_name.slice(0, 32), x + 3, y + 52);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Coords: ${Number(f.gps_latitude).toFixed(5)}, ${Number(f.gps_longitude).toFixed(5)}  |  ${Number(f.land_area_hectares || 0).toFixed(2)} ha`,
        x + 3,
        y + 57
      );
      doc.text(`Acquired: ${snap?.acquisitionDate || 'N/A'}  |  Cloud: ${typeof snap?.cloudCoverPct === 'number' ? `${snap.cloudCoverPct}%` : 'N/A'}`, x + 3, y + 62);
      doc.text(`Scene ID: ${(snap?.sceneId || 'N/A').slice(0, 42)}`, x + 3, y + 67);
      const wdpaSrc = ev?.protectedAreaOverlap?.source === 'postgis_wdpa' ? 'PostGIS WDPA' : 'BBox fallback';
      const badge = ev?.falsePositiveMitigated ? 'SAR-Verified Shade' : f.satellite_status.toUpperCase();
      doc.text(`Verdict: ${badge}  |  PA Check: ${wdpaSrc}`, x + 3, y + 72);
      if (snap?.source) {
        doc.setTextColor(100, 116, 139);
        doc.text(`Source: ${snap.source}`, x + 3, y + 77);
      }
    });
  }

  // Reserve bottom margin on autoTable pages so content never collides with the page footer
  const attribution = buildPassportAttribution({
    isDemoPreview: Boolean(input.isDemoPreview),
    isWhiteLabel: Boolean(input.isWhiteLabel),
    hsCode: input.hsCode,
    medium: 'pdf',
  });

  // Legal attribution per UNEP-WCMC WDPA Terms of Service (lifted cleanly above footer rule)
  const totalPages = Math.max(1, doc.internal.pages.length - 1);
  doc.setPage(totalPages);
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(attribution.legalNote, 14, 279, { maxWidth: 182 });

  // Clean per-page audit-seal footer with clickable attribution link (non-white-label only)
  if (attribution.showFooter) {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      doc.setPage(pageNum);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.line(14, 285, 196, 285);

      doc.setFontSize(7.2);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(attribution.pdfShortText, 14, 290);

      const pageLabel = `Page ${pageNum} of ${totalPages}`;
      const pageLabelWidth = doc.getTextWidth(pageLabel);
      doc.setTextColor(100, 116, 139);
      doc.text(pageLabel, 196 - pageLabelWidth, 290);

      if (attribution.showCta && attribution.ctaUrl && attribution.pdfCtaLabel) {
        const ctaText = attribution.pdfCtaLabel;
        const ctaWidth = doc.getTextWidth(ctaText);
        const ctaX = 196 - pageLabelWidth - 6 - ctaWidth;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 76, 58);
        doc.textWithLink(ctaText, ctaX, 290, { url: attribution.ctaUrl });
      }
    }
  }

  const safeBrand = input.exporterName.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 32);
  const safeRef = input.referenceNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeBrand ? `${safeBrand}_` : ''}${safeRef}_EUDR_Audit_Dossier.pdf`);
}
