// lib/auditDossierGenerator.ts — Tamper-Evident SHA-256 Checksum & Official EUDR Audit Dossier PDF

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PortSimulationReport } from './eudrVerificationEngine';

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
  farmers: Array<{
    farmer_name: string;
    village?: string | null;
    district?: string | null;
    state?: string | null;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    satellite_status: string;
    geometry_geojson?: { type: string } | null;
    satellite_evidence?: {
      sarVhDeltaDb?: number | null;
      falsePositiveMitigated?: boolean;
      ndvi2020?: number | null;
      ndviCurrent?: number | null;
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
  doc.text(`Tamper-Evident SHA-256: ${input.sha256Hash.slice(0, 32)}...`, 14, 29);

  // Key Shipment & CHA Metadata
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Shipment & Customs (CHA) Summary', 14, 44);

  autoTable(doc, {
    startY: 47,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    body: [
      ['Exporter / Supplier', `${input.exporterName} (${input.exporterLocation})`, 'EU Buyer / Operator', `${input.buyerName} (${input.buyerCountry})`],
      ['HS / CN Code', input.hsCode, 'Net Mass (kg)', `${input.netMassKg.toLocaleString()} kg`],
      ['Origin Risk Tier', `${input.simulation.countryTier} Risk (Art. 13 Simplified)`, 'Port Readiness', `${input.simulation.score}% — ${input.simulation.readyForPort ? 'READY' : 'REVIEW'}`],
      ['Exporter EORI', input.exporterEori || 'N/A (Non-EU Exporter Handoff)', '5-Yr Retention', 'Active (EU Art. 12)'],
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
    styles: { fontSize: 7.5, cellPadding: 2 },
    head: [['Producer / Plot', 'Location', 'Coordinates (WGS 84)', 'Area (ha)', 'Geometry', 'Multi-Sensor Verification']],
    body: input.farmers.map((f) => {
      const ev = f.satellite_evidence;
      const sensorNote = ev
        ? `${f.satellite_status}${ev.falsePositiveMitigated ? ' (SAR-Verified Shade)' : ''}${
            typeof ev.ndvi2020 === 'number' && typeof ev.ndviCurrent === 'number'
              ? ` | NDVI ${ev.ndvi2020.toFixed(2)}→${ev.ndviCurrent.toFixed(2)}`
              : ''
          }${typeof ev.sarVhDeltaDb === 'number' ? ` | SAR ${ev.sarVhDeltaDb > 0 ? '+' : ''}${ev.sarVhDeltaDb}dB` : ''}`
        : f.satellite_status;
      return [
        f.farmer_name,
        [f.village, f.district, f.state].filter(Boolean).join(', ') || 'India',
        `${Number(f.gps_latitude).toFixed(5)}, ${Number(f.gps_longitude).toFixed(5)}`,
        Number(f.land_area_hectares || 0).toFixed(2),
        f.geometry_geojson?.type === 'Polygon' ? 'Polygon' : 'Point',
        sensorNote,
      ];
    }),
  });

  doc.save(`${input.referenceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}_EUDR_Audit_Dossier.pdf`);
}
