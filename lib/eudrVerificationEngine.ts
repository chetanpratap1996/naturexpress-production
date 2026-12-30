// lib/eudrVerificationEngine.ts — Multi-layer EUDR Audit, Mass-Balance & Port-Block Simulator

import { isPlotEudrGeometryValid, type EUDRGeometry } from './geojsonUtils';
import { getCountryBenchmark, inferCommodityFromHsCode, isLeatherOrHidesExcluded } from './eudrCatalog';

export interface AuditPlotInput {
  id: string;
  farmer_name?: string | null;
  crop_type?: string | null;
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  land_area_hectares?: number | null;
  geometry_geojson?: EUDRGeometry | null;
  satellite_status?: string | null;
  deforestation_detected?: boolean | null;
  ndvi_2020?: number | null;
  ndvi_current?: number | null;
  yield_kg?: number | null;
  legality_status?: string | null;
}

export interface MassBalanceResult {
  passed: boolean;
  declaredNetMassKg: number;
  verifiedCapacityKg: number;
  unverifiedPlotsMixed: number;
  issues: string[];
}

export interface PortGateCheck {
  id: string;
  label: string;
  passed: boolean;
  severity: 'blocker' | 'warning' | 'info';
  detail: string;
}

export interface PortSimulationReport {
  readyForPort: boolean;
  score: number;
  countryTier: 'Low' | 'Standard' | 'High';
  article13Eligible: boolean;
  gates: PortGateCheck[];
  massBalance: MassBalanceResult;
  checkedAt: string;
}

export interface CommodityConversionPreset {
  id: string;
  commodity: string;
  stage: string;
  label: string;
  factor: number; // Output kg per 1 kg raw input
}

export const INDIA_COMMODITY_CONVERSIONS: CommodityConversionPreset[] = [
  { id: 'coffee_cherry_green', commodity: 'Coffee', stage: 'green_bean', label: 'Coffee Cherry → Green Coffee Bean (0.20x)', factor: 0.20 },
  { id: 'coffee_parchment_green', commodity: 'Coffee', stage: 'green_bean', label: 'Coffee Parchment → Green Coffee Bean (0.80x)', factor: 0.80 },
  { id: 'coffee_green_direct', commodity: 'Coffee', stage: 'green_bean', label: 'Clean Green Coffee → Export Bean (1.00x)', factor: 1.00 },
  { id: 'rubber_latex_drc', commodity: 'Rubber', stage: 'dry_rubber', label: 'Field Latex → Dry Rubber DRC (0.33x)', factor: 0.33 },
  { id: 'rubber_sheet_direct', commodity: 'Rubber', stage: 'dry_rubber', label: 'RSS Smoked Sheet → Export Sheet (1.00x)', factor: 1.00 },
  { id: 'wood_log_sawn', commodity: 'Wood', stage: 'sawn_timber', label: 'Round Timber Logs → Sawn Timber (0.55x)', factor: 0.55 },
  { id: 'cocoa_wet_dry', commodity: 'Cocoa', stage: 'dry_beans', label: 'Wet Cocoa Beans → Dry Fermented Beans (0.40x)', factor: 0.40 },
];

export function convertRawToExportKg(rawKg: number, conversionFactor: number): number {
  const safeFactor = conversionFactor > 0 && conversionFactor <= 1 ? conversionFactor : 1;
  return Math.round(Number(rawKg || 0) * safeFactor * 100) / 100;
}

/**
 * Check remaining silo balance & prevent double-counting across multiple exporters.
 */
export function checkSiloRemainingBalance(params: {
  totalConvertedKg: number;
  alreadyAllocatedKg: number;
  requestedKg: number;
  siloStatus: string;
}): { allowed: boolean; remainingKg: number; reason?: string } {
  if (params.siloStatus === 'contaminated_locked') {
    return { allowed: false, remainingKg: 0, reason: 'Silo is locked due to unverified material mixing.' };
  }
  const remainingKg = Math.max(0, Math.round((params.totalConvertedKg - params.alreadyAllocatedKg) * 100) / 100);
  if (params.requestedKg <= 0) {
    return { allowed: false, remainingKg, reason: 'Requested allocation must be greater than 0 kg.' };
  }
  if (params.requestedKg > remainingKg) {
    return {
      allowed: false,
      remainingKg,
      reason: `Requested ${params.requestedKg.toLocaleString()} kg exceeds remaining verified balance (${remainingKg.toLocaleString()} kg).`,
    };
  }
  return { allowed: true, remainingKg };
}

/**
 * Estimate maximum plausible annual yield (kg/ha) if farmer-level yield_kg is not explicitly entered.
 * Used as a sanity ceiling against ghost-plot / mass-balance fraud.
 */
function getMaxPlausibleYieldPerHa(hsCode: string): number {
  const code = (hsCode || '').replace(/\./g, '');
  if (code.startsWith('0901') || code.startsWith('2101')) return 3500; // Coffee kg/ha
  if (code.startsWith('4001') || code.startsWith('4011')) return 4000; // Rubber kg/ha
  if (code.startsWith('1801') || code.startsWith('180')) return 2500;  // Cocoa kg/ha
  if (code.startsWith('1201')) return 4500;                             // Soy kg/ha
  if (code.startsWith('1511')) return 25000;                            // Oil palm FFB/oil kg/ha
  return 15000;                                                         // Timber / general
}

function inferCommodityFromCropLabel(cropType: string | null | undefined): string | null {
  const c = (cropType || '').toLowerCase().trim();
  if (!c) return null;
  if (c.includes('coffee') || c.includes('arabica') || c.includes('robusta')) return 'Coffee';
  if (c.includes('rubber') || c.includes('latex')) return 'Rubber';
  if (c.includes('wood') || c.includes('timber') || c.includes('furniture') || c.includes('teak') || c.includes('paper')) return 'Wood';
  if (c.includes('cocoa') || c.includes('cacao')) return 'Cocoa';
  if (c.includes('palm')) return 'Oil Palm';
  if (c.includes('soy')) return 'Soya';
  if (c.includes('cattle') || c.includes('beef')) return 'Cattle';
  return null;
}

export function verifyBatchMassBalance(
  plots: AuditPlotInput[],
  declaredNetMassKg: number,
  hsCode: string
): MassBalanceResult {
  const issues: string[] = [];
  let unverifiedPlotsMixed = 0;
  let mismatchedCropPlots = 0;
  let verifiedCapacityKg = 0;
  const maxPerHa = getMaxPlausibleYieldPerHa(hsCode);
  const expectedCommodity = inferCommodityFromHsCode(hsCode);

  for (const p of plots) {
    const plotCommodity = inferCommodityFromCropLabel(p.crop_type);
    if (
      expectedCommodity !== 'Unknown' &&
      plotCommodity !== null &&
      plotCommodity !== expectedCommodity
    ) {
      mismatchedCropPlots++;
      continue;
    }
    const isSatOk = p.satellite_status === 'compliant' && !p.deforestation_detected;
    if (!isSatOk) {
      unverifiedPlotsMixed++;
      continue;
    }
    const explicitYield = Number(p.yield_kg || 0);
    const areaHa = Math.max(0.1, Number(p.land_area_hectares || 0));
    verifiedCapacityKg += explicitYield > 0 ? explicitYield : areaHa * maxPerHa;
  }

  if (mismatchedCropPlots > 0) {
    issues.push(
      `${mismatchedCropPlots} plot(s) declare a different commodity than HS ${hsCode} (${expectedCommodity}). Remove mismatched plots to prevent cross-commodity mixing.`
    );
  }
  if (unverifiedPlotsMixed > 0) {
    issues.push(
      `${unverifiedPlotsMixed} unverified or at-risk plot(s) are mixed into this batch. EUDR forbids mixing verified and unverified origins.`
    );
  }
  if (declaredNetMassKg <= 0) {
    issues.push('Shipment net mass (kg) must be greater than 0.');
  } else if (verifiedCapacityKg > 0 && declaredNetMassKg > verifiedCapacityKg) {
    issues.push(
      `Declared net mass (${declaredNetMassKg.toLocaleString()} kg) exceeds verified plot capacity (${Math.round(verifiedCapacityKg).toLocaleString()} kg).`
    );
  }

  return {
    passed: issues.length === 0,
    declaredNetMassKg,
    verifiedCapacityKg: Math.round(verifiedCapacityKg),
    unverifiedPlotsMixed,
    issues,
  };
}

/**
 * Multi-layer satellite consensus check combining Sentinel-2 NDVI delta with 2020 cutoff thresholds.
 */
export function evaluateSatelliteConsensus(plot: AuditPlotInput): {
  status: 'compliant' | 'at_risk' | 'non_compliant';
  reason: string;
} {
  if (plot.deforestation_detected) {
    return { status: 'non_compliant', reason: 'Deforestation flagged after 31 Dec 2020 cutoff.' };
  }
  if (
    typeof plot.ndvi_2020 === 'number' &&
    typeof plot.ndvi_current === 'number' &&
    plot.ndvi_2020 > 0.45 &&
    plot.ndvi_2020 - plot.ndvi_current > 0.22
  ) {
    return {
      status: 'at_risk',
      reason: `Significant canopy NDVI drop (${plot.ndvi_2020.toFixed(2)} → ${plot.ndvi_current.toFixed(2)}) since 2020.`,
    };
  }
  if (plot.satellite_status === 'compliant') {
    return { status: 'compliant', reason: 'Verified deforestation-free post-31 Dec 2020.' };
  }
  return { status: 'at_risk', reason: 'Satellite verification pending or incomplete.' };
}

/**
 * Pre-Shipment "Port-Block Simulator" — runs all 6 EUDR gates before container dispatch.
 */
export function runPortBlockSimulation(params: {
  originCountry: string;
  hsCode: string;
  netMassKg: number;
  plots: AuditPlotInput[];
  legalityDocsCount?: number;
}): PortSimulationReport {
  const { originCountry, hsCode, netMassKg, plots, legalityDocsCount = 0 } = params;
  const benchmark = getCountryBenchmark(originCountry);
  const gates: PortGateCheck[] = [];

  // Gate 1: HS Code & 2026 Leather Exclusion
  const leatherExcluded = isLeatherOrHidesExcluded(hsCode);
  gates.push({
    id: 'hs_scope',
    label: 'Annex I HS Code & 2026 Scope Check',
    passed: Boolean(hsCode?.trim()) && !leatherExcluded,
    severity: 'blocker',
    detail: leatherExcluded
      ? `HS ${hsCode} (cattle hides/leather) is EXCLUDED from EUDR under Delegated Reg (EU) 2026/2102.`
      : hsCode?.trim()
        ? `HS ${hsCode} is valid under EUDR Annex I.`
        : 'Missing commodity HS code.',
  });

  // Gate 2: Country Benchmarking (Article 13)
  gates.push({
    id: 'country_benchmark',
    label: `Origin Benchmarking (${benchmark.tier} Risk)`,
    passed: true,
    severity: 'info',
    detail: benchmark.summary,
  });

  // Gate 3: Plot Geometry (RFC 7946 + >4 ha Polygon + Self-Intersection)
  const invalidGeom = plots
    .map((p, i) => ({ label: p.farmer_name || `Plot #${i + 1}`, check: isPlotEudrGeometryValid(p) }))
    .filter((x) => !x.check.valid);

  gates.push({
    id: 'geometry_rfc7946',
    label: 'Article 9 Geolocation & Polygon Integrity',
    passed: plots.length > 0 && invalidGeom.length === 0,
    severity: 'blocker',
    detail:
      plots.length === 0
        ? 'No farm plots linked to shipment.'
        : invalidGeom.length === 0
          ? `All ${plots.length} plot(s) pass WGS 84, >4 ha polygon & self-intersection checks.`
          : `${invalidGeom.length} plot(s) failed: ${invalidGeom[0].label} (${invalidGeom[0].check.reason})`,
  });

  // Gate 4: Satellite Consensus (31 Dec 2020 Cutoff)
  const satIssues = plots.filter((p) => evaluateSatelliteConsensus(p).status !== 'compliant');
  gates.push({
    id: 'satellite_2020',
    label: 'Satellite 31 Dec 2020 Deforestation-Free',
    passed: plots.length > 0 && satIssues.length === 0,
    severity: 'blocker',
    detail:
      plots.length === 0
        ? 'No plots available for satellite check.'
        : satIssues.length === 0
          ? `100% of ${plots.length} plot(s) verified deforestation-free.`
          : `${satIssues.length} plot(s) failed or pending satellite verification.`,
  });

  // Gate 5: Batch Mass-Balance & Segregation
  const massBalance = verifyBatchMassBalance(plots, netMassKg, hsCode);
  gates.push({
    id: 'mass_balance',
    label: 'Batch Mass-Balance & Zero-Mixing',
    passed: massBalance.passed,
    severity: 'blocker',
    detail: massBalance.passed
      ? `Net mass (${netMassKg.toLocaleString()} kg) reconciled within verified capacity (${massBalance.verifiedCapacityKg.toLocaleString()} kg).`
      : massBalance.issues[0],
  });

  // Gate 6: Legality Evidence (Warning for Low Risk if missing, Blocker for Standard/High)
  const hasLegality = legalityDocsCount > 0 || plots.some((p) => p.legality_status === 'verified');
  gates.push({
    id: 'legality_vault',
    label: 'Country of Production Legality Proof',
    passed: hasLegality,
    severity: benchmark.tier === 'Low' ? 'warning' : 'blocker',
    detail: hasLegality
      ? `${legalityDocsCount || 'Verified'} legality record(s) attached for 5-year audit retention.`
      : 'No land/harvest legality documents uploaded yet (upload Khasra/RTC/Permit to strengthen EU buyer audit defense).',
  });

  const blockersFailed = gates.filter((g) => g.severity === 'blocker' && !g.passed).length;
  const passedCount = gates.filter((g) => g.passed).length;
  const score = Math.round((passedCount / gates.length) * 100);

  return {
    readyForPort: blockersFailed === 0,
    score,
    countryTier: benchmark.tier,
    article13Eligible: benchmark.article13Simplified,
    gates,
    massBalance,
    checkedAt: new Date().toISOString(),
  };
}
