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

  // Cocoa
  { code: '1801.00', commodity: 'Cocoa', label: '1801.00 — Cocoa beans, whole or broken, raw or roasted' },
  { code: '1803.10', commodity: 'Cocoa', label: '1803.10 — Cocoa paste, not defatted' },
  { code: '1804.00', commodity: 'Cocoa', label: '1804.00 — Cocoa butter, fat and oil' },
  { code: '1805.00', commodity: 'Cocoa', label: '1805.00 — Cocoa powder, unsweetened' },
  { code: '1806.32', commodity: 'Cocoa', label: '1806.32 — Chocolate and cocoa food preparations' },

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
  'GB', 'UK', 'UNITED KINGDOM',
  'CA', 'CANADA',
  'AU', 'AUSTRALIA',
  'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'PL', 'SE', 'AT', 'DK', 'FI', 'IE', 'PT',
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
  const raw = (countryCodeOrName || 'IN').trim().toUpperCase();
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

export function inferHsCodeFromProduct(productType: string | null | undefined): string {
  const p = (productType || '').toLowerCase();
  if (p.includes('coffee')) return '0901.11';
  if (p.includes('rubber') || p.includes('tyre')) return '4001.22';
  if (p.includes('wood') || p.includes('timber') || p.includes('furniture') || p.includes('paper')) return '4407.99';
  if (p.includes('cocoa') || p.includes('chocolate')) return '1801.00';
  if (p.includes('palm')) return '1511.10';
  if (p.includes('soy')) return '1201.90';
  if (p.includes('cattle') || p.includes('beef')) return '0202.30';
  return '0901.11';
}
