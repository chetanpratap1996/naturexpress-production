// lib/ddsChainerEngine.ts
// Re-Export Lot Allocation Ledger & Provenance Engine for Dutch/Belgian traders.
// Reuses NatureXpress's lib/ddsReferenceValidator.ts and lib/lotGenealogy.ts.
// Uses exact integer grams internally (BigInt-safe arithmetic via Math.round(kg * 1000))
// to eliminate floating-point drift on tonnage reconciliation.

import Papa from 'papaparse';
import { validateInboundDdsReference } from './ddsReferenceValidator';
import { traceLotAncestry, type LotEdge, type LotNode } from './lotGenealogy';
import {
  decideCustomsCode,
  type CompanySize,
  type CustomsDecisionResult,
  type CustomsProcedure,
  type SupplyChainRole,
} from './reExportRulesEngine';

export interface MasterInboundLot {
  id: string;
  lotCode: string;
  commodity: string;
  hsCode: string;
  originCountry: string;
  supplierName: string;
  referenceNumber: string;
  verificationNumber?: string;
  declaredKg: number;
  role: SupplyChainRole;
  companySize: CompanySize;
  entryPort?: string;
  receivedDate?: string;
}

export interface DownstreamSplit {
  id: string;
  invoiceNo: string;
  buyerName: string;
  buyerEori?: string;
  destinationCountry: string; // ISO-2 e.g. DE, BE, IT, UK, CH, NL
  procedure: CustomsProcedure;
  role: SupplyChainRole;
  companySize: CompanySize;
  allocatedKg: number;
  conversionFactor?: number; // e.g. 1.0 green coffee unchanged, 0.80 roasted
  shipmentDate?: string;
  /** Optional explicit override reference if buyer checks a different lot */
  upstreamRefOverride?: string;
  /** Reversal link for append-only ledger integrity */
  reversesSplitId?: string;
}

export interface EvaluatedSplit {
  split: DownstreamSplit;
  netOutputKg: number;
  shareOfMasterPct: number;
  decision: CustomsDecisionResult;
  refValidation: ReturnType<typeof validateInboundDdsReference>;
  issues: string[];
  status: 'ok' | 'warning' | 'blocked';
}

export interface ReExportLedgerReport {
  master: MasterInboundLot;
  masterRefValidation: ReturnType<typeof validateInboundDdsReference>;
  declaredKg: number;
  allocatedKg: number;
  remainingKg: number;
  utilizationPct: number;
  overAllocatedKg: number;
  massBalanceValid: boolean;
  ghostTonnageDetected: boolean;
  evaluatedSplits: EvaluatedSplit[];
  ancestryIssues: string[];
  hardBlockers: string[];
  warnings: string[];
  duplicateInvoices: string[];
  summaryHashInput: string;
}

const toGrams = (kg: number): number => {
  if (!Number.isFinite(kg)) return 0;
  return Math.round(kg * 1000);
};
const fromGrams = (g: number): number => g / 1000;

/**
 * Evaluate a Master Inbound Lot against all Downstream Splits/Re-Exports.
 * Uses exact gram integers to prevent floating-point drift (never allocates 100,000.0001 kg).
 */
export function evaluateReExportLedger(
  master: MasterInboundLot,
  splits: DownstreamSplit[]
): ReExportLedgerReport {
  const masterRefValidation = validateInboundDdsReference({
    referenceNumber: master.referenceNumber,
    verificationNumber: master.verificationNumber,
  });

  const declaredG = Math.max(0, toGrams(master.declaredKg));
  const reversedIds = new Set(
    splits.filter((s) => s.reversesSplitId).map((s) => s.reversesSplitId!)
  );
  const activeSplits = splits.filter((s) => !s.reversesSplitId && !reversedIds.has(s.id));

  let allocatedG = 0;
  const invoiceCounts = new Map<string, number>();

  const evaluatedSplits: EvaluatedSplit[] = activeSplits.map((split) => {
    const allocG = toGrams(split.allocatedKg);
    const factor =
      typeof split.conversionFactor === 'number' &&
      Number.isFinite(split.conversionFactor) &&
      split.conversionFactor > 0 &&
      split.conversionFactor <= 1
        ? split.conversionFactor
        : 1;
    const outputG = Math.round(allocG * factor);

    if (allocG > 0) allocatedG += allocG;

    const invKey = split.invoiceNo.trim().toUpperCase();
    if (invKey) invoiceCounts.set(invKey, (invoiceCounts.get(invKey) || 0) + 1);

    const refToCheck = split.upstreamRefOverride?.trim() || master.referenceNumber;
    const refValidation = validateInboundDdsReference({
      referenceNumber: refToCheck,
      verificationNumber: master.verificationNumber,
    });

    const decision = decideCustomsCode({
      isAnnexICovered: true,
      procedure: split.procedure,
      role: split.role,
      companySize: split.companySize,
      hasUpstreamDdsReference: refValidation.validFormat,
      commodity: master.commodity,
    });

    const issues: string[] = [];
    if (allocG <= 0) {
      issues.push('Allocated quantity must be greater than 0 kg.');
    }
    if (!refValidation.validFormat && decision.referenceRequired !== 'NONE') {
      issues.push(
        `Invalid upstream DDS reference "${refToCheck}" — required for ${decision.code}.`
      );
    }
    if (decision.code === 'CANNOT_DECIDE') {
      issues.push(decision.missingQuestion || 'Incomplete customs facts — cannot decide code.');
    }
    if (!split.buyerName?.trim()) {
      issues.push('Buyer counterparty name missing (required for 5-year records).');
    }

    const hasBlocker =
      allocG <= 0 ||
      (!refValidation.validFormat && decision.referenceRequired === 'DDS_REFERENCE') ||
      decision.code === 'CANNOT_DECIDE';

    const status: EvaluatedSplit['status'] = hasBlocker
      ? 'blocked'
      : issues.length > 0 || !refValidation.validFormat
        ? 'warning'
        : 'ok';

    return {
      split,
      netOutputKg: fromGrams(outputG),
      shareOfMasterPct: declaredG > 0 ? Math.round((allocG / declaredG) * 10000) / 100 : 0,
      decision,
      refValidation,
      issues,
      status,
    };
  });

  const duplicateInvoices = Array.from(invoiceCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([inv]) => inv);

  const remainingG = declaredG - allocatedG;
  const overAllocatedG = Math.max(0, allocatedG - declaredG);
  const ghostTonnageDetected = overAllocatedG > 0;
  const utilizationPct = declaredG > 0 ? Math.round((allocatedG / declaredG) * 10000) / 100 : 0;

  // Cross-verify with existing lib/lotGenealogy.ts DAG anti-ghost-tonnage engine
  const nodes: LotNode[] = [
    {
      id: master.id,
      lotCode: master.lotCode,
      stage: 'container_shipment',
      plotVerified: masterRefValidation.validFormat,
      totalOutputKg: fromGrams(declaredG),
    },
    ...evaluatedSplits.map((ev) => ({
      id: ev.split.id,
      lotCode: ev.split.invoiceNo || ev.split.id,
      stage: 'blended_export_lot' as const,
      totalOutputKg: ev.netOutputKg,
    })),
  ];
  const edges: LotEdge[] = evaluatedSplits
    .filter((ev) => ev.split.allocatedKg > 0)
    .map((ev) => ({
      parentLotId: master.id,
      childLotId: ev.split.id,
      inputRawKg: ev.split.allocatedKg,
      outputConvertedKg: ev.netOutputKg,
      conversionFactor:
        typeof ev.split.conversionFactor === 'number' && ev.split.conversionFactor > 0
          ? ev.split.conversionFactor
          : 1,
    }));

  const ancestryIssues: string[] = [];
  if (evaluatedSplits.length > 0) {
    const ancestry = traceLotAncestry(nodes, edges, evaluatedSplits[0].split.id);
    ancestryIssues.push(...ancestry.massBalanceIssues);
  }

  const hardBlockers: string[] = [];
  if (ghostTonnageDetected) {
    hardBlockers.push(
      `Ghost-tonnage over-allocation detected: ${fromGrams(allocatedG).toLocaleString()} kg allocated against ${fromGrams(declaredG).toLocaleString()} kg declared (+${fromGrams(overAllocatedG).toLocaleString()} kg excess).`
    );
  }
  if (!masterRefValidation.validFormat) {
    hardBlockers.push(
      `Master inbound DDS reference "${master.referenceNumber}" failed EU TRACES NT format validation.`
    );
  }
  const blockedSplits = evaluatedSplits.filter((s) => s.status === 'blocked');
  if (blockedSplits.length > 0) {
    hardBlockers.push(
      `${blockedSplits.length} downstream split(s) have blocking errors or missing customs facts.`
    );
  }

  const warnings: string[] = [];
  if (duplicateInvoices.length > 0) {
    warnings.push(`Duplicate invoice number(s) detected: ${duplicateInvoices.join(', ')}.`);
  }
  if (!master.verificationNumber?.trim()) {
    warnings.push('Master verification number not recorded — recommended for internal 5-year archive.');
  }

  const summaryHashInput = JSON.stringify({
    lot: master.lotCode,
    ref: master.referenceNumber,
    declaredG,
    allocatedG,
    splits: evaluatedSplits.map((e) => [
      e.split.invoiceNo,
      e.split.destinationCountry,
      toGrams(e.split.allocatedKg),
      e.decision.code,
    ]),
  });

  return {
    master,
    masterRefValidation,
    declaredKg: fromGrams(declaredG),
    allocatedKg: fromGrams(allocatedG),
    remainingKg: fromGrams(remainingG),
    utilizationPct,
    overAllocatedKg: fromGrams(overAllocatedG),
    massBalanceValid: !ghostTonnageDetected && ancestryIssues.length === 0,
    ghostTonnageDetected,
    evaluatedSplits,
    ancestryIssues,
    hardBlockers,
    warnings,
    duplicateInvoices,
    summaryHashInput,
  };
}

/** Parse a messy broker/trader split CSV into DownstreamSplit[] */
export function parseSplitsCsv(rawCsv: string, defaultSize: CompanySize = 'medium_large'): DownstreamSplit[] {
  const parsed = Papa.parse<Record<string, string>>(rawCsv.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim().toLowerCase(),
  });

  const rows = parsed.data || [];
  return rows.map((row, idx) => {
    const dest = String(
      row.destination || row.country || row.dest || row.destination_country || 'DE'
    )
      .trim()
      .toUpperCase()
      .slice(0, 2);
    const kgRaw = String(row.kg || row.allocated_kg || row.quantity_kg || row.net_mass_kg || row.mass || '0')
      .replace(/,/g, '')
      .trim();
    const allocatedKg = Number(kgRaw) || 0;
    const isNonEu = ['UK', 'GB', 'CH', 'NO', 'US', 'JP', 'AE', 'CA', 'TR'].includes(dest);
    const procRaw = String(row.procedure || '').toLowerCase();
    const procedure: CustomsProcedure = procRaw.includes('export')
      ? 'export_outside_eu'
      : procRaw.includes('reimport') || procRaw.includes('re_import')
        ? 're_import_eu'
        : procRaw.includes('warehouse')
          ? 'customs_warehouse_transit'
          : isNonEu
            ? 'export_outside_eu'
            : 'intra_eu_sale';

    return {
      id: `csv-split-${Date.now()}-${idx}`,
      invoiceNo: String(row.invoice || row.invoice_no || `INV-2026-${String(idx + 1).padStart(3, '0')}`).trim(),
      buyerName: String(row.buyer || row.buyer_name || row.customer || `EU Buyer ${idx + 1}`).trim(),
      buyerEori: row.eori ? String(row.eori).trim().toUpperCase() : undefined,
      destinationCountry: dest || 'DE',
      procedure,
      role: 'downstream_operator_trader',
      companySize: defaultSize,
      allocatedKg,
      conversionFactor: row.conversion_factor ? Number(row.conversion_factor) || 1 : 1,
      shipmentDate: row.date || new Date().toISOString().slice(0, 10),
      upstreamRefOverride: row.ref || row.dds_ref || undefined,
    };
  });
}

/** Generate customs-broker-ready CSV export */
export function buildBrokerCsv(report: ReExportLedgerReport): string {
  const header = [
    'InvoiceNo',
    'Buyer',
    'BuyerEORI',
    'Destination',
    'Procedure',
    'TARIC_Code',
    'DDS_Reference_On_Declaration',
    'Allocated_Kg',
    'Net_Output_Kg',
    'Share_Pct',
    'Rule_Version',
    'Status',
  ].join(',');

  const lines = report.evaluatedSplits.map((ev) => {
    const refOut =
      ev.decision.referenceRequired === 'DDS_REFERENCE' ||
      ev.decision.referenceRequired === 'CONVENTIONAL_OR_SUPPLIER_REF'
        ? ev.split.upstreamRefOverride || report.master.referenceNumber
        : ev.decision.referenceRequired === 'CONVENTIONAL_99EU'
          ? ev.decision.conventionalRef || '99EU9999999999'
          : 'NONE';

    return [
      ev.split.invoiceNo,
      `"${ev.split.buyerName.replace(/"/g, '""')}"`,
      ev.split.buyerEori || '',
      ev.split.destinationCountry,
      ev.split.procedure,
      ev.decision.code,
      refOut,
      ev.split.allocatedKg.toFixed(3),
      ev.netOutputKg.toFixed(3),
      ev.shareOfMasterPct.toFixed(2),
      ev.decision.ruleVersion,
      ev.status.toUpperCase(),
    ].join(',');
  });

  return [header, ...lines].join('\n');
}

/** Mask verification number for zero-leak external exports */
export function maskVerificationCode(code?: string): string {
  const clean = String(code || '').trim();
  if (!clean) return 'Not provided';
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 2)}${'•'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-2)}`;
}

// ── Realistic Rotterdam 222.4t Coffee Demo Preset (with 2 realistic traps!) ──
export function getRotterdamDemoPreset(includeErrors = true): {
  master: MasterInboundLot;
  splits: DownstreamSplit[];
} {
  const master: MasterInboundLot = {
    id: 'master-rtm-2026-001',
    lotCode: 'RTM-COF-2026-0418',
    commodity: 'Green Coffee (Arabica)',
    hsCode: '0901.11',
    originCountry: 'IN',
    supplierName: 'Malnad Highlands Coffee Co. (Kodagu)',
    referenceNumber: '26NL0004829104',
    verificationNumber: 'NX9V7K2P',
    declaredKg: 222_400,
    role: 'first_operator',
    companySize: 'medium_large',
    entryPort: 'Port of Rotterdam (NL)',
    receivedDate: '2026-12-12',
  };

  const baseSplits: DownstreamSplit[] = [
    { id: 'sp-1', invoiceNo: 'INV-RTM-101', buyerName: 'Speicherstadt Roasters GmbH', buyerEori: 'DE1122334455', destinationCountry: 'DE', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 35_000, shipmentDate: '2026-12-18' },
    { id: 'sp-2', invoiceNo: 'INV-RTM-102', buyerName: 'Bremen Kaffee Handel AG', buyerEori: 'DE9988776655', destinationCountry: 'DE', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 24_000, shipmentDate: '2026-12-19' },
    { id: 'sp-3', invoiceNo: 'INV-RTM-103', buyerName: 'Antwerp Green Beans NV', buyerEori: 'BE0412345678', destinationCountry: 'BE', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 22_500, shipmentDate: '2026-12-20' },
    { id: 'sp-4', invoiceNo: 'INV-RTM-104', buyerName: 'Torino Espresso S.r.l.', buyerEori: 'IT01234567890', destinationCountry: 'IT', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'micro_small', allocatedKg: 18_500, shipmentDate: '2026-12-21' },
    { id: 'sp-5', invoiceNo: 'INV-RTM-105', buyerName: 'Lyon Café Distribution SAS', buyerEori: 'FR12345678901', destinationCountry: 'FR', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 16_400, shipmentDate: '2026-12-22' },
    { id: 'sp-6', invoiceNo: 'INV-RTM-106', buyerName: 'Amsterdam Micro Roastery BV', buyerEori: 'NL851234567B01', destinationCountry: 'NL', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'micro_small', allocatedKg: 12_000, shipmentDate: '2026-12-23' },
    { id: 'sp-7', invoiceNo: 'INV-RTM-107', buyerName: 'Zurich Specialty Traders AG', destinationCountry: 'CH', procedure: 'export_outside_eu', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 20_000, shipmentDate: '2026-12-24' },
    { id: 'sp-8', invoiceNo: 'INV-RTM-108', buyerName: 'Thames Coffee Importers Ltd', destinationCountry: 'GB', procedure: 'export_outside_eu', role: 'downstream_operator_trader', companySize: 'micro_small', allocatedKg: 14_000, shipmentDate: '2026-12-26' },
    { id: 'sp-9', invoiceNo: 'INV-RTM-109', buyerName: 'Madrid Tostadores SL', buyerEori: 'ESB12345678', destinationCountry: 'ES', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 15_000, shipmentDate: '2026-12-27' },
    { id: 'sp-10', invoiceNo: 'INV-RTM-110', buyerName: 'Ghent Bonded Storage NV', buyerEori: 'BE0887766554', destinationCountry: 'BE', procedure: 'customs_warehouse_transit', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 15_000, shipmentDate: '2026-12-28' },
    { id: 'sp-11', invoiceNo: 'INV-RTM-111', buyerName: 'Nordic Roasters AS (Oslo)', destinationCountry: 'NO', procedure: 'export_outside_eu', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: 14_000, shipmentDate: '2026-12-29' },
    { id: 'sp-12', invoiceNo: 'INV-RTM-112', buyerName: 'Utrecht Reserve Warehouse BV', buyerEori: 'NL823456789B01', destinationCountry: 'NL', procedure: 'intra_eu_sale', role: 'downstream_operator_trader', companySize: 'medium_large', allocatedKg: includeErrors ? 24_000 : 16_000, shipmentDate: '2026-12-30' },
  ];

  if (includeErrors) {
    // Realistic trap #2: a malformed override reference on an operator-role shipment
    baseSplits[11].role = 'first_operator';
    baseSplits[11].upstreamRefOverride = 'INVALID-REF-99';
  }

  return { master, splits: baseSplits };
}
