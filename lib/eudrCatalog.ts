// lib/eudrCatalog.ts — EUDR 2026 Regulatory Catalog (Annex I HS Codes, Country Benchmarking, Filing Roles)

export type EUDRCommodity =
  | 'Coffee'
  | 'Rubber'
  | 'Wood'
  | 'Cocoa'
  | 'Oil Palm'
  | 'Soya'
  | 'Cattle';

export type CountryRiskTier = 'Low' | 'Standard' | 'High';

export type EUDRFilingRole =
  | 'indian_exporter_handoff'
  | 'eu_operator'
  | 'downstream_operator'
  | 'micro_small_primary';

export interface AnnexIHSCode {
  code: string;
  commodity: EUDRCommodity;
  label: string;
  notes?: string;
}

/**
 * EUDR Annex I HS/CN Codes (updated for 2026 simplification: Delegated Reg (EU) 2026/2102).
 * NOTE: Cattle hides, skins, and leather (ex 4101, 4104, 4107) were officially EXCLUDED in 2026.
 */
export const EUDR_ANNEX_I_HS_CODES: AnnexIHSCode[] = [
  // Coffee
  { code: '0901.11', commodity: 'Coffee', label: '0901.11 — Coffee, not roasted, not decaffeinated' },
  { code: '0901.12', commodity: 'Coffee', label: '0901.12 — Coffee, not roasted, decaffeinated' },
  { code: '0901.21', commodity: 'Coffee', label: '0901.21 — Coffee, roasted, not decaffeinated' },
  { code: '0901.22', commodity: 'Coffee', label: '0901.22 — Coffee, roasted, decaffeinated' },
  { code: '2101.11', commodity: 'Coffee', label: '2101.11 — Extracts, essences & concentrates of coffee (soluble/instant)' },

  // Rubber
  { code: '4001.10', commodity: 'Rubber', label: '4001.10 — Natural rubber latex' },
  { code: '4001.21', commodity: 'Rubber', label: '4001.21 — Smoked sheets of natural rubber' },
  { code: '4001.22', commodity: 'Rubber', label: '4001.22 — Technically specified natural rubber (TSNR)' },
  { code: '4001.29', commodity: 'Rubber', label: '4001.29 — Other natural rubber in primary forms' },
  { code: '4011.10', commodity: 'Rubber', label: '4011.10 — New pneumatic tyres of rubber (motor cars)' },
  { code: '4011.20', commodity: 'Rubber', label: '4011.20 — New pneumatic tyres of rubber (buses/lorries)' },
  { code: '4015.19', commodity: 'Rubber', label: '4015.19 — Rubber gloves & apparel articles' },

  // Wood, Furniture & Paper
  { code: '4401.11', commodity: 'Wood', label: '4401.11 — Fuel wood, coniferous' },
  { code: '4403.99', commodity: 'Wood', label: '4403.99 — Wood in the rough (timber logs)' },
  { code: '4407.99', commodity: 'Wood', label: '4407.99 — Sawn or chipped wood (> 6mm)' },
  { code: '4412.31', commodity: 'Wood', label: '4412.31 — Plywood, veneered panels & laminated wood' },
  { code: '4418.20', commodity: 'Wood', label: '4418.20 — Builders’ joinery & carpentry (doors/frames)' },
  { code: '4703.21', commodity: 'Wood', label: '4703.21 — Chemical wood pulp, semi-bleached/bleached' },
  { code: '4802.55', commodity: 'Wood', label: '4802.55 — Uncoated paper & paperboard' },
  { code: '9403.30', commodity: 'Wood', label: '9403.30 — Wooden furniture (office)' },
  { code: '9403.50', commodity: 'Wood', label: '9403.50 — Wooden furniture (bedroom)' },
  { code: '9403.60', commodity: 'Wood', label: '9403.60 — Other wooden furniture' },

  // Cocoa (Annex I headings 1801–1806)
  { code: '1801.00', commodity: 'Cocoa', label: '1801.00 — Cocoa beans, whole or broken, raw or roasted' },
  { code: '1802.00', commodity: 'Cocoa', label: '1802.00 — Cocoa shells, husks, skins and other cocoa waste' },
  { code: '1803.10', commodity: 'Cocoa', label: '1803.10 — Cocoa paste, not defatted' },
  { code: '1803.20', commodity: 'Cocoa', label: '1803.20 — Cocoa paste, wholly or partly defatted' },
  { code: '1804.00', commodity: 'Cocoa', label: '1804.00 — Cocoa butter, fat and oil' },
  { code: '1805.00', commodity: 'Cocoa', label: '1805.00 — Cocoa powder, unsweetened' },
  { code: '1806.10', commodity: 'Cocoa', label: '1806.10 — Cocoa powder with added sugar or sweetening matter' },
  { code: '1806.20', commodity: 'Cocoa', label: '1806.20 — Other chocolate preparations in blocks/slabs >2 kg' },
  { code: '1806.31', commodity: 'Cocoa', label: '1806.31 — Chocolate bars/blocks, filled' },
  { code: '1806.32', commodity: 'Cocoa', label: '1806.32 — Chocolate and cocoa food preparations, not filled' },
  { code: '1806.90', commodity: 'Cocoa', label: '1806.90 — Other chocolate and food preparations containing cocoa' },

  // Oil Palm
  { code: '1511.10', commodity: 'Oil Palm', label: '1511.10 — Crude palm oil' },
  { code: '1511.90', commodity: 'Oil Palm', label: '1511.90 — Refined palm oil and fractions' },
  { code: '1513.21', commodity: 'Oil Palm', label: '1513.21 — Crude palm kernel or babassu oil' },
  { code: '3823.19', commodity: 'Oil Palm', label: '3823.19 — Industrial fatty acids (palm derivatives)' },

  // Soya
  { code: '1201.90', commodity: 'Soya', label: '1201.90 — Soya beans, other than seed' },
  { code: '1507.10', commodity: 'Soya', label: '1507.10 — Crude soya-bean oil' },
  { code: '2304.00', commodity: 'Soya', label: '2304.00 — Oilcake & solid residues from soya-bean oil' },

  // Cattle (Live & Beef ONLY — Leather/Hides excluded in 2026)
  { code: '0102.21', commodity: 'Cattle', label: '0102.21 — Live pure-bred breeding cattle' },
  { code: '0201.30', commodity: 'Cattle', label: '0201.30 — Fresh or chilled boneless beef' },
  { code: '0202.30', commodity: 'Cattle', label: '0202.30 — Frozen boneless beef' },
];

export const EXCLUDED_2026_HS_CODES = ['4101', '4104', '4107', '4114', '4202', '4203', '6403'];

export function isLeatherOrHidesExcluded(hsCode: string): boolean {
  const clean = (hsCode || '').replace(/\./g, '').trim();
  return EXCLUDED_2026_HS_CODES.some((prefix) => clean.startsWith(prefix));
}

/**
 * EU Country Benchmarking (Implementing Regulation (EU) 2025/1093)
 */
const LOW_RISK_COUNTRIES = new Set([
  'IN', 'INDIA',
  'US', 'USA', 'UNITED STATES',
  'CN', 'CHINA',
  'VN', 'VIETNAM',
  'JP', 'JAPAN',
  'GB', 'UK', 'UNITED KINGDOM', 'XI',
  'CA', 'CANADA',
  'AU', 'AUSTRALIA',
  // All EU-27 Member States (Implementing Regulation (EU) 2025/1093)
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

const HIGH_RISK_COUNTRIES = new Set([
  'BY', 'BELARUS',
  'MM', 'MYANMAR',
  'KP', 'NORTH KOREA',
  'RU', 'RUSSIA',
]);

export interface CountryBenchmarkInfo {
  country: string;
  tier: CountryRiskTier;
  article13Simplified: boolean;
  euInspectionRatePct: number;
  summary: string;
}

export function getCountryBenchmark(countryCodeOrName: string | null | undefined): CountryBenchmarkInfo {
  const raw = (countryCodeOrName || '').trim().toUpperCase();
  if (!raw) {
    return {
      country: 'UNKNOWN',
      tier: 'Standard',
      article13Simplified: false,
      euInspectionRatePct: 3,
      summary: 'Country of production is missing — cannot apply Low-Risk Article 13 simplification. Treating as Standard-Risk until origin country is verified.',
    };
  }
  if (HIGH_RISK_COUNTRIES.has(raw)) {
    return {
      country: raw,
      tier: 'High',
      article13Simplified: false,
      euInspectionRatePct: 9,
      summary: 'High-Risk origin: Full Article 10 risk assessment, Article 11 mitigation, and 9% EU authority checks apply.',
    };
  }
  if (LOW_RISK_COUNTRIES.has(raw)) {
    return {
      country: raw,
      tier: 'Low',
      article13Simplified: true,
      euInspectionRatePct: 1,
      summary: 'Low-Risk origin (Implementing Reg (EU) 2025/1093): Eligible for Article 13 Simplified Due Diligence (1% EU check rate). Geolocation, 31 Dec 2020 cutoff, legality & DDS remain mandatory.',
    };
  }
  return {
    country: raw,
    tier: 'Standard',
    article13Simplified: false,
    euInspectionRatePct: 3,
    summary: 'Standard-Risk origin: Full Article 10 risk assessment & Article 11 mitigation required (3% EU check rate).',
  };
}

export interface CommodityComplianceNote {
  commodity: EUDRCommodity;
  title: string;
  keyRule: string;
  deadlineNote: string;
  dataRequirement: string;
}

/**
 * Commodity-specific EUDR guidance reflecting Reg. (EU) 2025/2650 & Reg. (EU) 2025/1093.
 * India "Low-Risk" waives ZERO geolocation, cutoff, legality, or DDS data requirements.
 */
export const COMMODITY_COMPLIANCE_NOTES: Partial<Record<EUDRCommodity, CommodityComplianceNote>> = {
  Coffee: {
    commodity: 'Coffee',
    title: 'Shade-Grown Coffee (Agroforestry)',
    keyRule: 'Sentinel-1 SAR + same-season 2020 phenology mitigates seasonal leaf-drop / shade-pruning false positives.',
    deadlineNote: 'Dec 30, 2026 application (Reg. (EU) 2025/2650). India low-risk waives zero plot data.',
    dataRequirement: '6-decimal GPS point (<4 ha) or closed RFC 7946 Polygon (>4 ha) + Dec 31, 2020 baseline.',
  },
  Rubber: {
    commodity: 'Rubber',
    title: 'Pooled Rubber & Latex Supply Chains',
    keyRule: 'Smallholder latex pooling requires strict two-lane segregation & lot mass balance across collection centers.',
    deadlineNote: 'Dec 30, 2026 application (Reg. (EU) 2025/2650). India low-risk waives zero plot data.',
    dataRequirement: 'Plot-level geolocation linked to every merged lot (zero unverified farm mixing).',
  },
  Wood: {
    commodity: 'Wood',
    title: 'Timber, Plywood & Wooden Furniture',
    keyRule: 'NO June 2027 extension for wood/timber/furniture exporters — full felling-plot geolocation required.',
    deadlineNote: 'Mandatory Dec 30, 2026 deadline (NO June 2027 grace extension for in-scope timber/furniture).',
    dataRequirement: 'Plot polygons (>4 ha), species/HS code (Ch. 44 / 9403), and felling legality evidence.',
  },
  Cocoa: {
    commodity: 'Cocoa',
    title: 'Cocoa Beans, Butter & Preparations',
    keyRule: 'Full plot-level traceability required from smallholder cocoa plots through fermentation/drying lots.',
    deadlineNote: 'Dec 30, 2026 application (Reg. (EU) 2025/2650). India low-risk waives zero plot data.',
    dataRequirement: '6-decimal WGS84 coordinates, >4 ha polygon rings, and Dec 31, 2020 deforestation-free proof.',
  },
};

export function inferCommodityFromHsCode(hsCode: string | null | undefined): EUDRCommodity | 'Unknown' {
  const clean = (hsCode || '').replace(/\./g, '').trim();
  if (clean.startsWith('0901') || clean.startsWith('2101')) return 'Coffee';
  if (clean.startsWith('40')) return 'Rubber';
  if (clean.startsWith('44') || clean.startsWith('47') || clean.startsWith('48') || clean.startsWith('9403')) return 'Wood';
  if (clean.startsWith('18')) return 'Cocoa';
  if (clean.startsWith('1511') || clean.startsWith('1513') || clean.startsWith('3823')) return 'Oil Palm';
  if (clean.startsWith('1201') || clean.startsWith('1507') || clean.startsWith('2304')) return 'Soya';
  if (clean.startsWith('0102') || clean.startsWith('0201') || clean.startsWith('0202')) return 'Cattle';
  return 'Unknown';
}

export function inferHsCodeFromProduct(productType: string | null | undefined): string {
  const p = (productType || '').toLowerCase().trim();
  if (!p) return '';
  if (p.includes('coffee')) return '0901.11';
  if (p.includes('rubber') || p.includes('tyre')) return '4001.22';
  if (p.includes('wood') || p.includes('timber') || p.includes('furniture') || p.includes('paper')) return '4407.99';
  if (p.includes('cocoa') || p.includes('cacao') || p.includes('chocolate')) return '1801.00';
  if (p.includes('palm')) return '1511.10';
  if (p.includes('soy')) return '1201.90';
  if (p.includes('cattle') || p.includes('beef')) return '0202.30';
  // Fail closed: never silently guess Coffee (0901.11) for unknown/other commodities
  return '';
}

export interface SupplementaryUnitSpec {
  unitCode: 'KGM' | 'MTQ' | 'NAR' | 'PA';
  label: string;
  requiredByTraces: boolean;
  note: string;
}

/**
 * EU TRACES NT / TARIC Supplementary Unit lookup by HS/CN prefix.
 * Prevents customs rejection on timber (m³), cattle/tyres (units/pairs), and bulk commodities (kg).
 */
export function getSupplementaryUnitForHsCode(hsCode: string | null | undefined): SupplementaryUnitSpec {
  const clean = String(hsCode || '').replace(/\./g, '').trim();
  if (clean.startsWith('4403') || clean.startsWith('4407') || clean.startsWith('4412')) {
    return {
      unitCode: 'MTQ',
      label: 'Cubic metres (m³)',
      requiredByTraces: true,
      note: 'EU TARIC/TRACES requires volume in m³ (MTQ) in addition to net mass (kg) for rough/sawn wood & plywood.',
    };
  }
  if (clean.startsWith('4418') || clean.startsWith('9403') || clean.startsWith('0102') || clean.startsWith('4011')) {
    return {
      unitCode: 'NAR',
      label: 'Number of items / head (NAR)',
      requiredByTraces: true,
      note: 'Declare item/head count (NAR) alongside net mass (kg) for furniture, doors, live cattle, or pneumatic tyres.',
    };
  }
  if (clean.startsWith('4015')) {
    return {
      unitCode: 'PA',
      label: 'Pairs (PA)',
      requiredByTraces: true,
      note: 'Rubber gloves/apparel (HS 4015) typically require pair count (PA) in addition to net mass (kg).',
    };
  }
  return {
    unitCode: 'KGM',
    label: 'Kilograms net mass (KGM)',
    requiredByTraces: false,
    note: 'Standard net mass in kg (KGM) satisfies TRACES NT goodsMeasure for this HS code.',
  };
}
