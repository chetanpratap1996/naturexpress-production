// lib/indiaLandUnits.ts — Converts Indian RTC / Pahani land area units to exact EUDR Hectares
// Supports Karnataka ("2 Acres 20 Guntas"), Kerala ("150 Cents"), Acres, Bigha (standard), sq.ft, and Hectares.

const ACRE_TO_HA = 0.40468564224;
const GUNTA_TO_HA = ACRE_TO_HA / 40;     // 0.010117 ha (Karnataka / Maharashtra)
const CENT_TO_HA = ACRE_TO_HA / 100;     // 0.004047 ha (Kerala / Coastal KA / TN)
const SQFT_TO_HA = 0.000009290304;
const SQM_TO_HA = 0.0001;
const STANDARD_BIGHA_TO_HA = 0.2529285;  // ~27,225 sq.ft approx; varies by state

export interface ParsedLandArea {
  hectares: number;
  requiresPolygon: boolean;
  sourceUnit: string;
  warning?: string;
}

/**
 * Parses messy Indian estate area text (e.g., "2A 20G", "2 Acres 20 Guntas", "150 cents",
 * "3.4 ha", "12 acres") into EUDR-standard hectares rounded to 4 decimals.
 */
export function parseIndianLandAreaToHectares(raw: string | number | null | undefined): ParsedLandArea | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    const ha = Math.round(raw * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: raw > 4, sourceUnit: 'ha' };
  }

  const text = String(raw).trim().toLowerCase().replace(/,/g, '');
  if (!text) return null;

  // Compound Karnataka RTC pattern: "2 acres 20 guntas" or "2a 20g"
  const compoundMatch = text.match(/^(\d+(?:\.\d+)?)\s*(?:acres?|ac|a)\s*(?:and\s*)?(\d+(?:\.\d+)?)\s*(?:guntas?|gunthas?|g)$/);
  if (compoundMatch) {
    const acres = Number(compoundMatch[1]);
    const guntas = Number(compoundMatch[2]);
    const rawHa = acres * ACRE_TO_HA + guntas * GUNTA_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return {
      hectares: ha,
      requiresPolygon: rawHa > 4,
      sourceUnit: 'acres+guntas',
      ...(guntas >= 40
        ? { warning: `${guntas} guntas is ≥ 40 (1 acre = 40 guntas) — verify RTC/Pahani entry.` }
        : {}),
    };
  }

  // Compound Kerala/TN pattern: "2 acres 50 cents"
  const compoundCentsMatch = text.match(/^(\d+(?:\.\d+)?)\s*(?:acres?|ac|a)\s*(?:and\s*)?(\d+(?:\.\d+)?)\s*(?:cents?|c)$/);
  if (compoundCentsMatch) {
    const acres = Number(compoundCentsMatch[1]);
    const cents = Number(compoundCentsMatch[2]);
    const rawHa = acres * ACRE_TO_HA + cents * CENT_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return {
      hectares: ha,
      requiresPolygon: rawHa > 4,
      sourceUnit: 'acres+cents',
      ...(cents >= 100
        ? { warning: `${cents} cents is ≥ 100 (1 acre = 100 cents) — verify land record entry.` }
        : {}),
    };
  }

  // Single numeric + unit
  const m = text.match(/^(\d+(?:\.\d+)?)\s*([a-z.\s]*)$/);
  if (!m) return null;
  const val = Number(m[1]);
  const unit = m[2].trim().replace(/\./g, '');
  if (!Number.isFinite(val) || val <= 0) return null;

  if (!unit || /^(ha|hectare|hectares|hec)$/.test(unit)) {
    const rawHa = val;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'ha' };
  }
  if (/^(acre|acres|ac)$/.test(unit)) {
    const rawHa = val * ACRE_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'acres' };
  }
  if (/^(gunta|guntas|guntha|gunthas)$/.test(unit)) {
    const rawHa = val * GUNTA_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'guntas' };
  }
  if (/^(cent|cents)$/.test(unit)) {
    const rawHa = val * CENT_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'cents' };
  }
  if (/^(bigha|bighas)$/.test(unit)) {
    const rawHa = val * STANDARD_BIGHA_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return {
      hectares: ha,
      requiresPolygon: rawHa > 4,
      sourceUnit: 'bigha',
      warning: 'Bigha size varies by Indian state — verify converted hectares against RTC/land record.',
    };
  }
  if (/^(sqft|sq ft|sft)$/.test(unit)) {
    const rawHa = val * SQFT_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'sqft' };
  }
  if (/^(sqm|sq m|m2)$/.test(unit)) {
    const rawHa = val * SQM_TO_HA;
    const ha = Math.round(rawHa * 10_000) / 10_000;
    return { hectares: ha, requiresPolygon: rawHa > 4, sourceUnit: 'sqm' };
  }

  return null;
}
