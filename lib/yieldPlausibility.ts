// lib/yieldPlausibility.ts — Anti-Laundering Yield-Plausibility Guard for EUDR Shipments
// Flags shipments where claimed export weight (kg) exceeds physically plausible agronomic
// output for the attached plot acreage (e.g., 40 MT of coffee attached to 2 ha of land).

export interface YieldBand {
  commodity: string;
  typicalKgPerHa: number;
  maxPlausibleKgPerHa: number;
  unitNote: string;
}

const YIELD_BANDS: Array<{ match: RegExp; band: YieldBand }> = [
  {
    match: /soluble|instant\s*coffee/i,
    band: {
      commodity: 'Soluble Coffee (green-equivalent)',
      typicalKgPerHa: 500,
      maxPlausibleKgPerHa: 1400,
      unitNote: 'kg dry soluble equiv / ha / year',
    },
  },
  {
    match: /arabica/i,
    band: {
      commodity: 'Arabica Coffee (clean green)',
      typicalKgPerHa: 900,
      maxPlausibleKgPerHa: 2400,
      unitNote: 'kg clean green / ha / year',
    },
  },
  {
    match: /robusta/i,
    band: {
      commodity: 'Robusta Coffee (clean green)',
      typicalKgPerHa: 1300,
      maxPlausibleKgPerHa: 3200,
      unitNote: 'kg clean green / ha / year',
    },
  },
  {
    match: /coffee|0901/i,
    band: {
      commodity: 'Coffee (clean green)',
      typicalKgPerHa: 1100,
      maxPlausibleKgPerHa: 3200,
      unitNote: 'kg clean green / ha / year',
    },
  },
  {
    match: /cocoa|cacao|1801/i,
    band: {
      commodity: 'Cocoa (dry beans)',
      typicalKgPerHa: 600,
      maxPlausibleKgPerHa: 2000,
      unitNote: 'kg dry beans / ha / year',
    },
  },
  {
    match: /rubber|4001|4002/i,
    band: {
      commodity: 'Natural Rubber (DRC)',
      typicalKgPerHa: 1600,
      maxPlausibleKgPerHa: 3000,
      unitNote: 'kg dry rubber / ha / year',
    },
  },
  {
    match: /palm|1511/i,
    band: {
      commodity: 'Palm Oil (CPO equiv)',
      typicalKgPerHa: 3800,
      maxPlausibleKgPerHa: 6500,
      unitNote: 'kg CPO / ha / year',
    },
  },
  {
    match: /soy|1201|1507/i,
    band: {
      commodity: 'Soybeans',
      typicalKgPerHa: 2800,
      maxPlausibleKgPerHa: 5000,
      unitNote: 'kg dry beans / ha / year',
    },
  },
  {
    match: /pepper|0904|spice/i,
    band: {
      commodity: 'Black Pepper / Spices',
      typicalKgPerHa: 900,
      maxPlausibleKgPerHa: 2500,
      unitNote: 'kg dry / ha / year',
    },
  },
  {
    match: /wood|timber|44\d\d/i,
    band: {
      commodity: 'Timber / Wood',
      typicalKgPerHa: 8000,
      maxPlausibleKgPerHa: 25000,
      unitNote: 'kg / ha (harvest batch)',
    },
  },
];

const DEFAULT_BAND: YieldBand = {
  commodity: 'General EUDR Commodity',
  typicalKgPerHa: 1500,
  maxPlausibleKgPerHa: 4000,
  unitNote: 'kg / ha / year',
};

export interface YieldPlausibilityResult {
  status: 'plausible' | 'elevated' | 'implausible' | 'insufficient_data';
  claimedKg: number;
  totalAreaHa: number;
  impliedKgPerHa: number | null;
  band: YieldBand;
  message: string;
}

export function resolveYieldBand(productTypeOrHs?: string | null): YieldBand {
  const input = String(productTypeOrHs || '').trim();
  for (const entry of YIELD_BANDS) {
    if (entry.match.test(input)) return entry.band;
  }
  return DEFAULT_BAND;
}

export function evaluateYieldPlausibility(input: {
  productType?: string | null;
  hsCode?: string | null;
  claimedNetWeightKg?: number | null;
  totalPlotAreaHa?: number | null;
}): YieldPlausibilityResult {
  const band = resolveYieldBand(`${input.productType || ''} ${input.hsCode || ''}`);
  const claimedKg = Number(input.claimedNetWeightKg ?? 0);
  const totalAreaHa = Number(input.totalPlotAreaHa ?? 0);

  if (!Number.isFinite(claimedKg) || claimedKg <= 0 || !Number.isFinite(totalAreaHa) || totalAreaHa <= 0) {
    return {
      status: 'insufficient_data',
      claimedKg: Math.max(0, Number.isFinite(claimedKg) ? claimedKg : 0),
      totalAreaHa: Math.max(0, Number.isFinite(totalAreaHa) ? totalAreaHa : 0),
      impliedKgPerHa: null,
      band,
      message: 'Shipment weight or total plot area is missing — yield plausibility cannot be verified.',
    };
  }

  const impliedKgPerHa = Math.round((claimedKg / totalAreaHa) * 10) / 10;

  if (impliedKgPerHa > band.maxPlausibleKgPerHa) {
    const ratio = (impliedKgPerHa / band.maxPlausibleKgPerHa).toFixed(1);
    return {
      status: 'implausible',
      claimedKg,
      totalAreaHa,
      impliedKgPerHa,
      band,
      message: `Potential mass-balance / laundering flag: ${impliedKgPerHa.toLocaleString()} kg/ha exceeds max plausible ${band.commodity} yield (${band.maxPlausibleKgPerHa.toLocaleString()} kg/ha, ${ratio}× limit). Attach additional source plots or verify net mass.`,
    };
  }

  if (impliedKgPerHa > band.typicalKgPerHa * 1.6) {
    return {
      status: 'elevated',
      claimedKg,
      totalAreaHa,
      impliedKgPerHa,
      band,
      message: `Elevated yield (${impliedKgPerHa.toLocaleString()} kg/ha vs typical ${band.typicalKgPerHa.toLocaleString()} kg/ha for ${band.commodity}). Keep harvest/curing records ready for EU auditor review.`,
    };
  }

  return {
    status: 'plausible',
    claimedKg,
    totalAreaHa,
    impliedKgPerHa,
    band,
    message: `Yield plausible: ${impliedKgPerHa.toLocaleString()} kg/ha is within expected ${band.commodity} agronomic range (max ${band.maxPlausibleKgPerHa.toLocaleString()} kg/ha).`,
  };
}
