// lib/demoTenants/shark.ts
// Zero-DB white-label demo tenant configuration & illustrative dataset for
// Shark Certification Pvt. Ltd. (Indore). All data is explicitly tagged as
// sample/illustrative preview data and contains zero real PII or live filings.

export interface DemoBrandConfig {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  monogram: string;
  logoUrl?: string;
  primary: string;      // Deep navy #0B2545
  primaryHover: string;
  accent: string;       // Teal #0E7C7B
  accentHover: string;
  accentTint: string;
  accentBorder: string;
  canvas: string;
  footerNote: string;
  location: string;
}

export type SharkVerticalId = 'soy' | 'wood' | 'rubber' | 'coffee' | 'cocoa';

export interface SharkSatelliteEvidence {
  isIllustrative: boolean;
  baselineDate: string;
  acquisitionDate: string;
  sceneId: string;
  cloudCoverPct: number;
  ndvi2020: number;
  ndviCurrent: number;
  sarVhDeltaDb: number;
  falsePositiveMitigated: boolean;
  mitigationReason: string;
  agroforestryLikely: boolean;
  reviewOutcome: string;
  protectedAreaOverlap: {
    flagged: boolean;
    zoneName?: string;
    source: 'heuristic_bbox';
  };
}

export interface SharkPlot {
  id: string;
  vertical: SharkVerticalId;
  verticalLabel: string;
  shipmentId: string;
  farmer_name: string;
  village: string;
  district: string;
  state: string;
  country: string;
  countryCode: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  satellite_status: 'compliant' | 'risk' | 'pending';
  deforestation_detected: boolean;
  satellite_checked_at: string;
  harvest_period: string;
  legality_status: string;
  crop_type: string;
  original_geometry_note: string;
  geometry_geojson: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  satellite_evidence: SharkSatelliteEvidence;
}

export interface SharkShipment {
  id: string;
  reference_number: string;
  vertical: SharkVerticalId;
  verticalLabel: string;
  commodity: string;
  hs_code: string;
  scheme: string;
  origin_region: string;
  origin_country: string;
  origin_country_code: string;
  origin_risk_tier: string;
  buyer_name: string;
  buyer_country: string;
  net_mass_kg: number;
  invoice_number: string;
  created_at: string;
  month_label: string;
  status: 'ready' | 'review' | 'draft';
  lifecycle_status: string;
  harvest_period: string;
  country_risk_checked_at: string;
  mass_balance_subtitle: string;
  sha256_hash: string;
  retention_until: string;
  traceability_stages: Array<{ stage: string; qtyLabel: string; ref: string }>;
  legality_evidence: Array<{
    category: string;
    documentType: string;
    authority: string;
    status: 'verified' | 'pending_review' | 'missing';
    note: string;
  }>;
  plotIds: string[];
}

export const SHARK_BRAND: DemoBrandConfig = {
  slug: 'shark',
  name: 'Shark Certification EUDR Hub',
  shortName: 'Shark EUDR',
  tagline: 'Certification & Traceability Preview · Indore',
  monogram: 'SC',
  logoUrl: '/images/shark-logo.png',
  primary: '#0B2545',
  primaryHover: '#081C36',
  accent: '#0E7C7B',
  accentHover: '#0A6261',
  accentTint: '#E6F4F4',
  accentBorder: '#B3DFDE',
  canvas: '#F4F7FA',
  footerNote: 'Interactive Preview · Sample Data · Powered by NatureXpress',
  location: 'Indore, Madhya Pradesh, India',
};

export const SHARK_VERTICAL_META: Record<
  SharkVerticalId,
  { label: string; short: string; region: string; hs: string; badgeBg: string; badgeText: string }
> = {
  soy: {
    label: 'Soy / ProTerra',
    short: 'Soy',
    region: 'Dewas / Indore, MP',
    hs: '1201.90',
    badgeBg: '#E6F4F4',
    badgeText: '#0E7C7B',
  },
  wood: {
    label: 'Solid Wood & Furniture',
    short: 'Wood',
    region: 'Indore, MP',
    hs: '4407.29',
    badgeBg: '#EEF2F6',
    badgeText: '#0B2545',
  },
  rubber: {
    label: 'Rubber / ISNR',
    short: 'Rubber',
    region: 'Kottayam, Kerala',
    hs: '4001.22',
    badgeBg: '#E0F2FE',
    badgeText: '#0369A1',
  },
  coffee: {
    label: 'Shade Coffee',
    short: 'Coffee',
    region: 'Kodagu, Karnataka',
    hs: '0901.11',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
  },
  cocoa: {
    label: 'West Africa Cocoa',
    short: 'Cocoa',
    region: 'Togo / Benin',
    hs: '1801.00',
    badgeBg: '#EDE9FE',
    badgeText: '#5B21B6',
  },
};

function makeBoxPolygon(lat: number, lng: number, dLat: number, dLng: number) {
  const r = (n: number) => Number(n.toFixed(6));
  // RFC 7946 closed counter-clockwise ring [lng, lat]
  return {
    type: 'Polygon' as const,
    coordinates: [
      [
        [r(lng - dLng), r(lat - dLat)],
        [r(lng + dLng), r(lat - dLat)],
        [r(lng + dLng), r(lat + dLat)],
        [r(lng - dLng), r(lat + dLat)],
        [r(lng - dLng), r(lat - dLat)],
      ],
    ],
  };
}

export const SHARK_PLOTS: SharkPlot[] = [
  // ── 1. Soy / ProTerra (Dewas / Indore, MP) ──────────────────────────────────
  {
    id: 'shk-soy-1',
    vertical: 'soy',
    verticalLabel: 'Soy / ProTerra',
    shipmentId: 'shk-ship-soy',
    farmer_name: 'Malwa Soy Collective — Plot A (Sample)',
    village: 'Sonkatch',
    district: 'Dewas',
    state: 'Madhya Pradesh',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 22.968421,
    gps_longitude: 76.342815,
    land_area_hectares: 8.4,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-12T09:15:00Z',
    harvest_period: '2026-10 to 2026-11',
    legality_status: 'verified',
    crop_type: 'Non-GM Soybean (ProTerra)',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 8.40 ha). Verified against Dec 31, 2020 baseline.',
    geometry_geojson: makeBoxPolygon(22.968421, 76.342815, 0.0013, 0.00145),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-20',
      acquisitionDate: '2026-12-10',
      sceneId: 'ILLUSTRATIVE_S2A_T43QDF_20261210',
      cloudCoverPct: 2.1,
      ndvi2020: 0.42,
      ndviCurrent: 0.44,
      sarVhDeltaDb: -0.2,
      falsePositiveMitigated: true,
      mitigationReason: 'Seasonal Kharif harvest cycle matched across 2020 & 2026 same-window Sentinel-2 scenes.',
      agroforestryLikely: false,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  {
    id: 'shk-soy-2',
    vertical: 'soy',
    verticalLabel: 'Soy / ProTerra',
    shipmentId: 'shk-ship-soy',
    farmer_name: 'Narmada Valley Growers — Plot B (Sample)',
    village: 'Sanwer',
    district: 'Indore',
    state: 'Madhya Pradesh',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 22.976512,
    gps_longitude: 75.829144,
    land_area_hectares: 6.2,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-12T09:16:00Z',
    harvest_period: '2026-10 to 2026-11',
    legality_status: 'verified',
    crop_type: 'Non-GM Soybean (ProTerra)',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 6.20 ha). Agricultural parcel since pre-2018.',
    geometry_geojson: makeBoxPolygon(22.976512, 75.829144, 0.0011, 0.00125),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-19',
      acquisitionDate: '2026-12-10',
      sceneId: 'ILLUSTRATIVE_S2A_T43QCF_20261210',
      cloudCoverPct: 3.4,
      ndvi2020: 0.39,
      ndviCurrent: 0.41,
      sarVhDeltaDb: 0.1,
      falsePositiveMitigated: false,
      mitigationReason: 'Consistent annual cropland signature with zero forest-to-agriculture conversion post-2020.',
      agroforestryLikely: false,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  // ── 2. Solid Wood & Furniture (Indore, MP) ──────────────────────────────────
  {
    id: 'shk-wood-1',
    vertical: 'wood',
    verticalLabel: 'Solid Wood & Furniture',
    shipmentId: 'shk-ship-wood',
    farmer_name: 'Vindhya Timber Cooperative — Block 4 (Sample)',
    village: 'Mhow',
    district: 'Indore',
    state: 'Madhya Pradesh',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 22.553208,
    gps_longitude: 75.764192,
    land_area_hectares: 12.6,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-14T11:05:00Z',
    harvest_period: '2026-09 to 2026-11',
    legality_status: 'verified',
    crop_type: 'Plantation Teak / Sheesham',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 12.60 ha). Plantation boundary matches MP transit permit.',
    geometry_geojson: makeBoxPolygon(22.553208, 75.764192, 0.0016, 0.00175),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-22',
      acquisitionDate: '2026-12-11',
      sceneId: 'ILLUSTRATIVE_S2B_T43QCF_20261211',
      cloudCoverPct: 5.0,
      ndvi2020: 0.68,
      ndviCurrent: 0.65,
      sarVhDeltaDb: -0.4,
      falsePositiveMitigated: true,
      mitigationReason: 'Selective plantation thinning verified against felling approval; no primary canopy loss.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  {
    id: 'shk-wood-2',
    vertical: 'wood',
    verticalLabel: 'Solid Wood & Furniture',
    shipmentId: 'shk-ship-wood',
    farmer_name: 'Satpura Agro-Forestry Parcel 9 (Sample)',
    village: 'Manpur',
    district: 'Indore',
    state: 'Madhya Pradesh',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 22.435104,
    gps_longitude: 75.615291,
    land_area_hectares: 5.8,
    satellite_status: 'risk',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-14T11:08:00Z',
    harvest_period: '2026-10 to 2026-11',
    legality_status: 'pending_review',
    crop_type: 'Solid Acacia / Mango Wood',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 5.80 ha). Flagged for manual auditor review of canopy thinning.',
    geometry_geojson: makeBoxPolygon(22.435104, 75.615291, 0.0011, 0.0012),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-21',
      acquisitionDate: '2026-12-11',
      sceneId: 'ILLUSTRATIVE_S2B_T43QCF_20261211B',
      cloudCoverPct: 8.6,
      ndvi2020: 0.71,
      ndviCurrent: 0.54,
      sarVhDeltaDb: -1.8,
      falsePositiveMitigated: false,
      mitigationReason: 'NDVI delta exceeds threshold; scheduled for Shark Certification field document cross-check.',
      agroforestryLikely: true,
      reviewOutcome: 'potential_change_detected',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  // ── 3. Rubber / ISNR (Kottayam, Kerala) ─────────────────────────────────────
  {
    id: 'shk-rub-1',
    vertical: 'rubber',
    verticalLabel: 'Rubber / ISNR',
    shipmentId: 'shk-ship-rubber',
    farmer_name: 'Meenachil Rubber Estate — Sec 2 (Sample)',
    village: 'Pala',
    district: 'Kottayam',
    state: 'Kerala',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 9.712604,
    gps_longitude: 76.683118,
    land_area_hectares: 4.9,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-15T07:40:00Z',
    harvest_period: '2026-09 to 2026-12',
    legality_status: 'verified',
    crop_type: 'Natural Rubber (ISNR-20)',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 4.90 ha). Mature rubber stand pre-dating Dec 2020.',
    geometry_geojson: makeBoxPolygon(9.712604, 76.683118, 0.001, 0.00105),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-16',
      acquisitionDate: '2026-12-09',
      sceneId: 'ILLUSTRATIVE_S2A_T43PFK_20261209',
      cloudCoverPct: 11.2,
      ndvi2020: 0.79,
      ndviCurrent: 0.77,
      sarVhDeltaDb: -0.2,
      falsePositiveMitigated: true,
      mitigationReason: 'Sentinel-1 C-band SAR confirms intact rubber plantation canopy through monsoon cloud cover.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  {
    id: 'shk-rub-2',
    vertical: 'rubber',
    verticalLabel: 'Rubber / ISNR',
    shipmentId: 'shk-ship-rubber',
    farmer_name: 'Kanjirappally Smallholder Cluster (Sample)',
    village: 'Kanjirappally',
    district: 'Kottayam',
    state: 'Kerala',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 9.557214,
    gps_longitude: 76.789412,
    land_area_hectares: 3.4,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-15T07:42:00Z',
    harvest_period: '2026-09 to 2026-12',
    legality_status: 'verified',
    crop_type: 'Natural Rubber (ISNR-10)',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon provided voluntarily for ≤4 ha plot.',
    geometry_geojson: makeBoxPolygon(9.557214, 76.789412, 0.00085, 0.0009),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-16',
      acquisitionDate: '2026-12-09',
      sceneId: 'ILLUSTRATIVE_S2A_T43PFK_20261209B',
      cloudCoverPct: 9.8,
      ndvi2020: 0.76,
      ndviCurrent: 0.75,
      sarVhDeltaDb: -0.1,
      falsePositiveMitigated: true,
      mitigationReason: 'Winter leaf-fall cycle mitigated using cross-polarized SAR backscatter series.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  // ── 4. Shade Coffee (Kodagu, Karnataka) ─────────────────────────────────────
  {
    id: 'shk-cof-1',
    vertical: 'coffee',
    verticalLabel: 'Shade Coffee',
    shipmentId: 'shk-ship-coffee',
    farmer_name: 'Coorg Mist Shade Estate (Sample)',
    village: 'Madikeri',
    district: 'Kodagu',
    state: 'Karnataka',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 12.424418,
    gps_longitude: 75.738219,
    land_area_hectares: 7.2,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-16T06:20:00Z',
    harvest_period: '2026-11 to 2026-12',
    legality_status: 'verified',
    crop_type: 'Shade-Grown Arabica Coffee',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 7.20 ha). Multi-tier native shade canopy preserved.',
    geometry_geojson: makeBoxPolygon(12.424418, 75.738219, 0.0012, 0.0013),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-18',
      acquisitionDate: '2026-12-08',
      sceneId: 'ILLUSTRATIVE_S2B_T43PDR_20261208C',
      cloudCoverPct: 4.1,
      ndvi2020: 0.78,
      ndviCurrent: 0.77,
      sarVhDeltaDb: -0.2,
      falsePositiveMitigated: true,
      mitigationReason: 'Silver oak shade-lopping seasonality separated from deforestation via SAR coherence.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  {
    id: 'shk-cof-2',
    vertical: 'coffee',
    verticalLabel: 'Shade Coffee',
    shipmentId: 'shk-ship-coffee',
    farmer_name: 'Kushalnagar Robusta Growers (Sample)',
    village: 'Suntikoppa',
    district: 'Kodagu',
    state: 'Karnataka',
    country: 'India',
    countryCode: 'IN',
    gps_latitude: 12.456102,
    gps_longitude: 75.834205,
    land_area_hectares: 4.6,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-16T06:22:00Z',
    harvest_period: '2026-11 to 2026-12',
    legality_status: 'verified',
    crop_type: 'Washed Robusta Coffee',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 4.60 ha). Zero boundary overlap with WDPA zones.',
    geometry_geojson: makeBoxPolygon(12.456102, 75.834205, 0.00095, 0.00105),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-18',
      acquisitionDate: '2026-12-08',
      sceneId: 'ILLUSTRATIVE_S2B_T43PDR_20261208D',
      cloudCoverPct: 3.9,
      ndvi2020: 0.74,
      ndviCurrent: 0.73,
      sarVhDeltaDb: -0.1,
      falsePositiveMitigated: true,
      mitigationReason: 'Multi-year baseline shows uninterrupted agroforestry cover since 2020.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  // ── 5. West Africa Cocoa (Togo / Benin) ─────────────────────────────────────
  {
    id: 'shk-coc-1',
    vertical: 'cocoa',
    verticalLabel: 'West Africa Cocoa',
    shipmentId: 'shk-ship-cocoa',
    farmer_name: 'Plateaux Cocoa Coop — Kpalimé (Sample)',
    village: 'Kpalimé',
    district: 'Kloto',
    state: 'Plateaux Region',
    country: 'Togo',
    countryCode: 'TG',
    gps_latitude: 6.900112,
    gps_longitude: 0.633184,
    land_area_hectares: 5.5,
    satellite_status: 'compliant',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-17T14:10:00Z',
    harvest_period: '2026-10 to 2026-12',
    legality_status: 'verified',
    crop_type: 'Fermented Cocoa Beans',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 5.50 ha). Verified clear of Missahohé forest reserve.',
    geometry_geojson: makeBoxPolygon(6.900112, 0.633184, 0.00105, 0.00115),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-14',
      acquisitionDate: '2026-12-12',
      sceneId: 'ILLUSTRATIVE_S2A_T31NBH_20261212',
      cloudCoverPct: 14.5,
      ndvi2020: 0.72,
      ndviCurrent: 0.71,
      sarVhDeltaDb: -0.2,
      falsePositiveMitigated: true,
      mitigationReason: 'Sentinel-1 SAR used to cross-verify stable cocoa agroforestry canopy under coastal cloud cover.',
      agroforestryLikely: true,
      reviewOutcome: 'no_change_detected_sample',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
  {
    id: 'shk-coc-2',
    vertical: 'cocoa',
    verticalLabel: 'West Africa Cocoa',
    shipmentId: 'shk-ship-cocoa',
    farmer_name: 'Mono Basin Cocoa Plot — Lokossa (Sample)',
    village: 'Lokossa',
    district: 'Mono',
    state: 'Mono Department',
    country: 'Benin',
    countryCode: 'BJ',
    gps_latitude: 6.638714,
    gps_longitude: 1.716712,
    land_area_hectares: 4.3,
    satellite_status: 'pending',
    deforestation_detected: false,
    satellite_checked_at: '2026-12-17T14:15:00Z',
    harvest_period: '2026-10 to 2026-12',
    legality_status: 'pending_review',
    crop_type: 'Sun-Dried Cocoa Beans',
    original_geometry_note: 'Closed 5-vertex WGS 84 polygon (geodesic area: 4.30 ha). Awaiting secondary cloud-free SAR pass.',
    geometry_geojson: makeBoxPolygon(6.638714, 1.716712, 0.0009, 0.0010),
    satellite_evidence: {
      isIllustrative: true,
      baselineDate: '2020-12-14',
      acquisitionDate: '2026-12-12',
      sceneId: 'ILLUSTRATIVE_S2A_T31NCH_20261212',
      cloudCoverPct: 38.4,
      ndvi2020: 0.69,
      ndviCurrent: 0.68,
      sarVhDeltaDb: -0.3,
      falsePositiveMitigated: false,
      mitigationReason: 'Optical scene exceeded 30% cloud threshold; queued for next Sentinel-1 pass.',
      agroforestryLikely: true,
      reviewOutcome: 'insufficient_imagery',
      protectedAreaOverlap: { flagged: false, source: 'heuristic_bbox' },
    },
  },
];

export const SHARK_SHIPMENTS: SharkShipment[] = [
  {
    id: 'shk-ship-soy',
    reference_number: 'SHK-SOY-2026-041',
    vertical: 'soy',
    verticalLabel: 'Soy / ProTerra',
    commodity: 'Non-GM Soybean',
    hs_code: '1201.90',
    scheme: 'ProTerra + EUDR',
    origin_region: 'Dewas / Indore, MP',
    origin_country: 'India',
    origin_country_code: 'IN',
    origin_risk_tier: 'Low Risk (Art. 13)',
    buyer_name: 'Nordic AgriFeed GmbH',
    buyer_country: 'DE',
    net_mass_kg: 48000,
    invoice_number: 'INV-SHK-2026-1041',
    created_at: '2026-12-12T10:00:00Z',
    month_label: 'Dec',
    status: 'ready',
    lifecycle_status: 'verified',
    harvest_period: '2026-10 to 2026-11',
    country_risk_checked_at: '2026-12-12',
    mass_balance_subtitle: 'Aligned with ProTerra Identity-Preserved chain of custody (Farm → Silo → Cleaner → Export)',
    sha256_hash: '9e8c4f12a7b3095d8821e6c3a44b71f0e2d9c6a1b54f8832e7d0c9a21b4f68e3',
    retention_until: '2031-12-12T00:00:00Z',
    traceability_stages: [
      { stage: 'Farm Plots', qtyLabel: '2 Plots · 14.6 ha', ref: 'DEW/IND-WGS84' },
      { stage: 'Harvest Lot', qtyLabel: '51,200 kg raw', ref: 'LOT-MP-2610' },
      { stage: 'ProTerra Silo', qtyLabel: 'Segregated Bin #4', ref: 'SILO-DEW-04' },
      { stage: 'Cleaning', qtyLabel: '48,000 kg net', ref: 'PROC-93.7%' },
      { stage: 'Export Batch', qtyLabel: '2 × 40ft FCL', ref: 'SHK-SOY-2026-041' },
    ],
    legality_evidence: [
      { category: 'Land Use & Tenure Rights', documentType: 'MP Bhu-Abhilekh Khasra / Khatauni', authority: 'MP Revenue Department', status: 'verified', note: 'Sample digital land records matched to WGS 84 boundaries.' },
      { category: 'ProTerra / Non-GM Audit', documentType: 'Identity-Preserved Scope Certificate', authority: 'Shark Certification Pvt. Ltd.', status: 'verified', note: 'Illustrative sample certificate for preview walkthrough.' },
      { category: 'Export & Trade Compliance', documentType: 'APEDA / Phytosanitary Certificate', authority: 'DPPQS India', status: 'verified', note: 'Sample export clearance document attached.' },
    ],
    plotIds: ['shk-soy-1', 'shk-soy-2'],
  },
  {
    id: 'shk-ship-wood',
    reference_number: 'SHK-WOD-2026-038',
    vertical: 'wood',
    verticalLabel: 'Solid Wood & Furniture',
    commodity: 'Solid Wood Furniture',
    hs_code: '9403.60',
    scheme: 'EUDR Timber',
    origin_region: 'Indore, MP',
    origin_country: 'India',
    origin_country_code: 'IN',
    origin_risk_tier: 'Low Risk (Art. 13)',
    buyer_name: 'Hanseatic Living BV',
    buyer_country: 'NL',
    net_mass_kg: 18500,
    invoice_number: 'INV-SHK-2026-1038',
    created_at: '2026-11-28T11:30:00Z',
    month_label: 'Nov',
    status: 'review',
    lifecycle_status: 'under_review',
    harvest_period: '2026-09 to 2026-11',
    country_risk_checked_at: '2026-12-14',
    mass_balance_subtitle: 'Aligned with timber chain-of-custody (Plantation → Sawmill → Factory → Container)',
    sha256_hash: '3a7b9d2e5c1f8406b2e9a4d7c3f8105b6e2a9d4c7f1b8305e6a2d9c4f7b18025',
    retention_until: '2031-11-28T00:00:00Z',
    traceability_stages: [
      { stage: 'Plantations', qtyLabel: '2 Plots · 18.4 ha', ref: 'IND-TIM-WGS84' },
      { stage: 'Log Extraction', qtyLabel: '31,000 kg roundwood', ref: 'TP-MP-8841' },
      { stage: 'Sawmill', qtyLabel: 'Kiln-dried sawn', ref: 'MILL-IND-02' },
      { stage: 'Manufacturing', qtyLabel: '18,500 kg net', ref: 'FURN-SET-240' },
      { stage: 'Export Batch', qtyLabel: '1 × 40ft HC', ref: 'SHK-WOD-2026-038' },
    ],
    legality_evidence: [
      { category: 'Felling & Transit Permits', documentType: 'MP Forest Dept. Transit Pass', authority: 'MP Forest Department', status: 'verified', note: 'Sample felling & transport permit linked to Block 4.' },
      { category: 'Plot Boundary Review', documentType: 'Parcel 9 Thinning Verification', authority: 'Shark Field Audit Team', status: 'pending_review', note: 'Illustrative exception open for secondary visual review.' },
      { category: 'Labour & Mill Compliance', documentType: 'Factory Safety & Wage Register', authority: 'MP Labour Department', status: 'verified', note: 'Sample annual social compliance record.' },
    ],
    plotIds: ['shk-wood-1', 'shk-wood-2'],
  },
  {
    id: 'shk-ship-rubber',
    reference_number: 'SHK-RUB-2026-033',
    vertical: 'rubber',
    verticalLabel: 'Rubber / ISNR',
    commodity: 'Natural Rubber (ISNR)',
    hs_code: '4001.22',
    scheme: 'ISNR / EUDR',
    origin_region: 'Kottayam, Kerala',
    origin_country: 'India',
    origin_country_code: 'IN',
    origin_risk_tier: 'Low Risk (Art. 13)',
    buyer_name: 'Rheinland Elastomers AG',
    buyer_country: 'DE',
    net_mass_kg: 21000,
    invoice_number: 'INV-SHK-2026-1033',
    created_at: '2026-10-19T08:15:00Z',
    month_label: 'Oct',
    status: 'ready',
    lifecycle_status: 'verified',
    harvest_period: '2026-09 to 2026-10',
    country_risk_checked_at: '2026-12-15',
    mass_balance_subtitle: 'Aligned with Rubber Board traceability (Estate → Latex/Cup-lump → ISNR Crumb → Export)',
    sha256_hash: '7f4e2c1a9b8d0536e4a2c7f1b9d80365e2a4c7f1b9d80365a2c4f7e1b9d80365',
    retention_until: '2031-10-19T00:00:00Z',
    traceability_stages: [
      { stage: 'Estates', qtyLabel: '2 Plots · 8.3 ha', ref: 'KTM-RUB-WGS84' },
      { stage: 'Field Latex', qtyLabel: '26,400 kg wet', ref: 'COL-PALA-11' },
      { stage: 'Coagulation', qtyLabel: 'Segregated lot', ref: 'VAT-ISNR-08' },
      { stage: 'Crumb Rubber', qtyLabel: '21,000 kg ISNR', ref: 'BATCH-20-K' },
      { stage: 'Export Batch', qtyLabel: '600 Bales', ref: 'SHK-RUB-2026-033' },
    ],
    legality_evidence: [
      { category: 'Land Use & Tenure Rights', documentType: 'Kerala Village Office Tax Receipt', authority: 'Kerala Land Revenue', status: 'verified', note: 'Sample plantation ownership records verified.' },
      { category: 'Board Registration', documentType: 'Rubber Board Dealer Licence', authority: 'Rubber Board of India', status: 'verified', note: 'Illustrative active licence linked to exporter.' },
      { category: 'Environmental Standards', documentType: 'KSPCB Effluent Consent', authority: 'Kerala Pollution Control Board', status: 'verified', note: 'Sample crumb factory consent certificate.' },
    ],
    plotIds: ['shk-rub-1', 'shk-rub-2'],
  },
  {
    id: 'shk-ship-coffee',
    reference_number: 'SHK-COF-2026-029',
    vertical: 'coffee',
    verticalLabel: 'Shade Coffee',
    commodity: 'Shade-Grown Coffee',
    hs_code: '0901.11',
    scheme: 'EUDR Agroforestry',
    origin_region: 'Kodagu, Karnataka',
    origin_country: 'India',
    origin_country_code: 'IN',
    origin_risk_tier: 'Low Risk (Art. 13)',
    buyer_name: 'Torrefazione Milano S.r.l.',
    buyer_country: 'IT',
    net_mass_kg: 19200,
    invoice_number: 'INV-SHK-2026-1029',
    created_at: '2026-09-24T06:45:00Z',
    month_label: 'Sep',
    status: 'ready',
    lifecycle_status: 'verified',
    harvest_period: '2026-11 to 2026-12',
    country_risk_checked_at: '2026-12-16',
    mass_balance_subtitle: 'Aligned with Coffee Board of India EUDR Traceability EOI (Plot → Harvest → Curing → Export)',
    sha256_hash: '5d2a8f4c1e9b7036a5d2f8c4e1b97036d5a2f8c4e1b97036a5d2f8c4e1b97036',
    retention_until: '2031-09-24T00:00:00Z',
    traceability_stages: [
      { stage: 'Shade Estates', qtyLabel: '2 Plots · 11.8 ha', ref: 'KDG-COF-WGS84' },
      { stage: 'Cherry Harvest', qtyLabel: '24,000 kg parchment', ref: 'HRV-KDG-09' },
      { stage: 'Wet Mill', qtyLabel: 'Segregated lot', ref: 'WM-MAD-03' },
      { stage: 'Curing Works', qtyLabel: '19,200 kg green', ref: '0.80× yield' },
      { stage: 'Export Batch', qtyLabel: '320 × 60kg Bags', ref: 'SHK-COF-2026-029' },
    ],
    legality_evidence: [
      { category: 'Land Use & Tenure Rights', documentType: 'Karnataka RTC / Pahani Record', authority: 'Karnataka Revenue Dept.', status: 'verified', note: 'Sample estate survey numbers matched to polygons.' },
      { category: 'Coffee Board Registration', documentType: 'RCMC & Export Permit', authority: 'Coffee Board of India', status: 'verified', note: 'Illustrative sample permit for EU consignment.' },
      { category: 'Labour & Wage Rights', documentType: 'Estate Muster Roll Declaration', authority: 'Karnataka Labour Dept.', status: 'verified', note: 'Sample compliance attestation attached.' },
    ],
    plotIds: ['shk-cof-1', 'shk-cof-2'],
  },
  {
    id: 'shk-ship-cocoa',
    reference_number: 'SHK-COC-2026-024',
    vertical: 'cocoa',
    verticalLabel: 'West Africa Cocoa',
    commodity: 'Cocoa Beans',
    hs_code: '1801.00',
    scheme: 'EUDR Cross-Border',
    origin_region: 'Togo / Benin',
    origin_country: 'Togo & Benin',
    origin_country_code: 'TG',
    origin_risk_tier: 'Standard Risk (Art. 11)',
    buyer_name: 'Antwerp Cacao Trading NV',
    buyer_country: 'BE',
    net_mass_kg: 25000,
    invoice_number: 'INV-SHK-2026-1024',
    created_at: '2026-08-18T14:00:00Z',
    month_label: 'Aug',
    status: 'draft',
    lifecycle_status: 'pending_imagery',
    harvest_period: '2026-10 to 2026-12',
    country_risk_checked_at: '2026-12-17',
    mass_balance_subtitle: 'West Africa cooperative traceability (Farm Plot → Buying Station → Fermentation → Port)',
    sha256_hash: 'c1e9b4a7d2f80536c1e9b4a7d2f80536c1e9b4a7d2f80536c1e9b4a7d2f80536',
    retention_until: '2031-08-18T00:00:00Z',
    traceability_stages: [
      { stage: 'Coop Plots', qtyLabel: '2 Plots · 9.8 ha', ref: 'TG/BJ-WGS84' },
      { stage: 'Wet Beans', qtyLabel: '58,000 kg pod eq.', ref: 'COL-KPL-22' },
      { stage: 'Fermentation', qtyLabel: 'Box Lot #19', ref: 'FERM-TG-19' },
      { stage: 'Drying & Grading', qtyLabel: '25,000 kg dry', ref: 'GRD-MAIN-1' },
      { stage: 'Port of Lomé', qtyLabel: '400 Jute Bags', ref: 'SHK-COC-2026-024' },
    ],
    legality_evidence: [
      { category: 'Cooperative Registration', documentType: 'Plateaux Coop Charter & Roster', authority: 'Togo Ministry of Agriculture', status: 'verified', note: 'Sample cooperative member registration.' },
      { category: 'Cloud-Free Satellite Pass', documentType: 'Secondary Sentinel-1 SAR Check', authority: 'NatureXpress Screening Engine', status: 'pending_review', note: 'Mono Basin optical scene exceeded 30% cloud threshold.' },
      { category: 'Child Labour & Social Audit', documentType: 'Community Remediation Attestation', authority: 'Shark Certification Field Auditor', status: 'verified', note: 'Illustrative social audit declaration.' },
    ],
    plotIds: ['shk-coc-1', 'shk-coc-2'],
  },
];

export const SHARK_MONTHLY_VOLUME = [
  { label: 'Jul', value: 1 },
  { label: 'Aug', value: 1 },
  { label: 'Sep', value: 1 },
  { label: 'Oct', value: 1 },
  { label: 'Nov', value: 1 },
  { label: 'Dec', value: 2 },
];

// ── Extended Enterprise Preview Datasets (Zero-DB, Illustrative) ─────────────

export interface SharkDdsRecord {
  id: string;
  shipmentId: string;
  ddsReference: string;
  vertical: SharkVerticalId;
  hsCode: string;
  originCountry: string;
  riskTier: 'Low Risk (Art. 13)' | 'Standard Risk (Art. 11)';
  buyerName: string;
  buyerCountry: string;
  netMassKg: number;
  plotCount: number;
  geojsonKb: number;
  readinessPct: number;
  status: 'ready_for_traces' | 'review_required' | 'awaiting_sar';
  updatedAt: string;
  notes: string;
}

export const SHARK_DDS_RECORDS: SharkDdsRecord[] = [
  {
    id: 'dds-soy-041',
    shipmentId: 'shk-ship-soy',
    ddsReference: 'DDS-SHK-2026-041',
    vertical: 'soy',
    hsCode: '1201.90',
    originCountry: 'India (MP)',
    riskTier: 'Low Risk (Art. 13)',
    buyerName: 'Nordic AgriFeed GmbH',
    buyerCountry: 'DE',
    netMassKg: 48000,
    plotCount: 2,
    geojsonKb: 1.84,
    readinessPct: 100,
    status: 'ready_for_traces',
    updatedAt: '2026-12-12',
    notes: 'All 6 EUDR gates pass. Closed WGS 84 polygons validated for TRACES NT.',
  },
  {
    id: 'dds-wood-038',
    shipmentId: 'shk-ship-wood',
    ddsReference: 'DDS-SHK-2026-038',
    vertical: 'wood',
    hsCode: '9403.60',
    originCountry: 'India (MP)',
    riskTier: 'Low Risk (Art. 13)',
    buyerName: 'Hanseatic Living BV',
    buyerCountry: 'NL',
    netMassKg: 18500,
    plotCount: 2,
    geojsonKb: 1.92,
    readinessPct: 83,
    status: 'review_required',
    updatedAt: '2026-12-14',
    notes: 'Parcel 9 selective thinning alert open for Shark auditor sign-off.',
  },
  {
    id: 'dds-rub-033',
    shipmentId: 'shk-ship-rubber',
    ddsReference: 'DDS-SHK-2026-033',
    vertical: 'rubber',
    hsCode: '4001.22',
    originCountry: 'India (KL)',
    riskTier: 'Low Risk (Art. 13)',
    buyerName: 'Rheinland Elastomers AG',
    buyerCountry: 'DE',
    netMassKg: 21000,
    plotCount: 2,
    geojsonKb: 1.76,
    readinessPct: 100,
    status: 'ready_for_traces',
    updatedAt: '2026-12-15',
    notes: 'Sentinel-1 SAR confirms intact rubber canopy through monsoon window.',
  },
  {
    id: 'dds-cof-029',
    shipmentId: 'shk-ship-coffee',
    ddsReference: 'DDS-SHK-2026-029',
    vertical: 'coffee',
    hsCode: '0901.11',
    originCountry: 'India (KA)',
    riskTier: 'Low Risk (Art. 13)',
    buyerName: 'Torrefazione Milano S.r.l.',
    buyerCountry: 'IT',
    netMassKg: 19200,
    plotCount: 2,
    geojsonKb: 1.81,
    readinessPct: 100,
    status: 'ready_for_traces',
    updatedAt: '2026-12-16',
    notes: 'Coffee Board EOI-aligned mass-balance chain verified.',
  },
  {
    id: 'dds-coc-024',
    shipmentId: 'shk-ship-cocoa',
    ddsReference: 'DDS-SHK-2026-024',
    vertical: 'cocoa',
    hsCode: '1801.00',
    originCountry: 'Togo & Benin',
    riskTier: 'Standard Risk (Art. 11)',
    buyerName: 'Antwerp Cacao Trading NV',
    buyerCountry: 'BE',
    netMassKg: 25000,
    plotCount: 2,
    geojsonKb: 1.88,
    readinessPct: 72,
    status: 'awaiting_sar',
    updatedAt: '2026-12-17',
    notes: 'Mono Basin optical pass exceeded cloud limit; secondary SAR queued.',
  },
];

export interface SharkSupplierCentre {
  id: string;
  name: string;
  type: 'ProTerra Silo' | 'Timber Sawmill' | 'Rubber Dealer & Crumb Unit' | 'Coffee Wet Mill & Curing' | 'Cocoa Cooperative' | 'Buying Station';
  vertical: SharkVerticalId;
  location: string;
  country: string;
  linkedPlots: number;
  capacityMt: number;
  segregation: 'Identity Preserved' | 'Segregated Lot';
  certification: string;
  status: 'verified' | 'review' | 'pending';
  lastAudit: string;
  shipmentId: string;
}

export const SHARK_SUPPLIERS: SharkSupplierCentre[] = [
  {
    id: 'sup-soy-dewas',
    name: 'Dewas ProTerra Silo & Cleaner #4 (Sample)',
    type: 'ProTerra Silo',
    vertical: 'soy',
    location: 'Sonkatch, Dewas, MP',
    country: 'India',
    linkedPlots: 2,
    capacityMt: 1200,
    segregation: 'Identity Preserved',
    certification: 'ProTerra Non-GM · EUDR',
    status: 'verified',
    lastAudit: '2026-11-28',
    shipmentId: 'shk-ship-soy',
  },
  {
    id: 'sup-wood-indore',
    name: 'Vindhya Timber Sawmill & Kiln Unit (Sample)',
    type: 'Timber Sawmill',
    vertical: 'wood',
    location: 'Mhow / Indore, MP',
    country: 'India',
    linkedPlots: 2,
    capacityMt: 450,
    segregation: 'Segregated Lot',
    certification: 'MP Forest TP · EUDR',
    status: 'review',
    lastAudit: '2026-12-02',
    shipmentId: 'shk-ship-wood',
  },
  {
    id: 'sup-rub-pala',
    name: 'Meenachil ISNR Crumb Rubber Unit (Sample)',
    type: 'Rubber Dealer & Crumb Unit',
    vertical: 'rubber',
    location: 'Pala, Kottayam, Kerala',
    country: 'India',
    linkedPlots: 2,
    capacityMt: 680,
    segregation: 'Segregated Lot',
    certification: 'Rubber Board · ISNR-20',
    status: 'verified',
    lastAudit: '2026-11-19',
    shipmentId: 'shk-ship-rubber',
  },
  {
    id: 'sup-cof-madikeri',
    name: 'Kodagu Shade Curing Works (Sample)',
    type: 'Coffee Wet Mill & Curing',
    vertical: 'coffee',
    location: 'Madikeri, Kodagu, Karnataka',
    country: 'India',
    linkedPlots: 2,
    capacityMt: 320,
    segregation: 'Identity Preserved',
    certification: 'Coffee Board EOI · EUDR',
    status: 'verified',
    lastAudit: '2026-12-04',
    shipmentId: 'shk-ship-coffee',
  },
  {
    id: 'sup-coc-kpalime',
    name: 'Plateaux Cocoa Cooperative (Sample)',
    type: 'Cocoa Cooperative',
    vertical: 'cocoa',
    location: 'Kpalimé, Plateaux Region',
    country: 'Togo',
    linkedPlots: 1,
    capacityMt: 510,
    segregation: 'Segregated Lot',
    certification: 'Art. 11 Standard Risk Pack',
    status: 'verified',
    lastAudit: '2026-12-06',
    shipmentId: 'shk-ship-cocoa',
  },
  {
    id: 'sup-coc-lokossa',
    name: 'Mono Basin Buying Station (Sample)',
    type: 'Buying Station',
    vertical: 'cocoa',
    location: 'Lokossa, Mono Department',
    country: 'Benin',
    linkedPlots: 1,
    capacityMt: 240,
    segregation: 'Segregated Lot',
    certification: 'Pending Secondary SAR',
    status: 'pending',
    lastAudit: '2026-12-11',
    shipmentId: 'shk-ship-cocoa',
  },
];

export interface SharkVaultDocument {
  id: string;
  title: string;
  category: 'Land Tenure' | 'Certification' | 'Permit / Export' | 'Satellite Proof' | 'Social & Labour';
  vertical: SharkVerticalId;
  authority: string;
  refNumber: string;
  retentionUntil: string;
  status: 'verified' | 'pending_review';
  shipmentId: string;
  uploadedAt: string;
}

export const SHARK_DOCUMENTS: SharkVaultDocument[] = [
  { id: 'doc-1', title: 'MP Bhu-Abhilekh Khasra / Khatauni Bundle', category: 'Land Tenure', vertical: 'soy', authority: 'MP Revenue Department', refNumber: 'MP-DEW-2026-881', retentionUntil: '2031-12-12', status: 'verified', shipmentId: 'shk-ship-soy', uploadedAt: '2026-12-10' },
  { id: 'doc-2', title: 'ProTerra Identity-Preserved Scope Certificate', category: 'Certification', vertical: 'soy', authority: 'Shark Certification Pvt. Ltd.', refNumber: 'SHK-PT-4092', retentionUntil: '2031-12-12', status: 'verified', shipmentId: 'shk-ship-soy', uploadedAt: '2026-12-11' },
  { id: 'doc-3', title: 'MP Forest Dept. Felling & Transit Pass', category: 'Permit / Export', vertical: 'wood', authority: 'MP Forest Department', refNumber: 'TP-MP-8841', retentionUntil: '2031-11-28', status: 'verified', shipmentId: 'shk-ship-wood', uploadedAt: '2026-11-26' },
  { id: 'doc-4', title: 'Parcel 9 Canopy Thinning Field Review', category: 'Satellite Proof', vertical: 'wood', authority: 'Shark Field Audit Team', refNumber: 'AUD-IND-091', retentionUntil: '2031-11-28', status: 'pending_review', shipmentId: 'shk-ship-wood', uploadedAt: '2026-12-14' },
  { id: 'doc-5', title: 'Kerala Village Office Tax Receipt Pack', category: 'Land Tenure', vertical: 'rubber', authority: 'Kerala Land Revenue', refNumber: 'KL-KTM-2026-114', retentionUntil: '2031-10-19', status: 'verified', shipmentId: 'shk-ship-rubber', uploadedAt: '2026-10-17' },
  { id: 'doc-6', title: 'Rubber Board Dealer & ISNR Licence', category: 'Certification', vertical: 'rubber', authority: 'Rubber Board of India', refNumber: 'RB-KTM-7731', retentionUntil: '2031-10-19', status: 'verified', shipmentId: 'shk-ship-rubber', uploadedAt: '2026-10-18' },
  { id: 'doc-7', title: 'Karnataka RTC / Pahani Estate Extract', category: 'Land Tenure', vertical: 'coffee', authority: 'Karnataka Revenue Dept.', refNumber: 'KA-KDG-2026-502', retentionUntil: '2031-09-24', status: 'verified', shipmentId: 'shk-ship-coffee', uploadedAt: '2026-09-20' },
  { id: 'doc-8', title: 'Coffee Board RCMC & Export Permit', category: 'Permit / Export', vertical: 'coffee', authority: 'Coffee Board of India', refNumber: 'CB-RCMC-9041', retentionUntil: '2031-09-24', status: 'verified', shipmentId: 'shk-ship-coffee', uploadedAt: '2026-09-22' },
  { id: 'doc-9', title: 'Plateaux Cooperative Charter & Member Roster', category: 'Social & Labour', vertical: 'cocoa', authority: 'Togo Ministry of Agriculture', refNumber: 'TG-PLT-2026-19', retentionUntil: '2031-08-18', status: 'verified', shipmentId: 'shk-ship-cocoa', uploadedAt: '2026-08-14' },
  { id: 'doc-10', title: 'Mono Basin Secondary Sentinel-1 SAR Queue', category: 'Satellite Proof', vertical: 'cocoa', authority: 'NatureXpress Screening Engine', refNumber: 'SAR-BJ-2026-04', retentionUntil: '2031-08-18', status: 'pending_review', shipmentId: 'shk-ship-cocoa', uploadedAt: '2026-12-17' },
];

export interface SharkPrePurchasePreset {
  id: string;
  label: string;
  vertical: SharkVerticalId;
  hsCode: string;
  lat: number;
  lng: number;
  areaHa: number;
  country: string;
  riskTier: 'Low Risk (Art. 13)' | 'Standard Risk (Art. 11)';
  verdict: 'proceed' | 'review';
  ndviDelta: string;
  wdpaOverlap: string;
  summary: string;
  checklist: string[];
}

export const SHARK_PRE_PURCHASE_PRESETS: SharkPrePurchasePreset[] = [
  {
    id: 'pre-soy',
    label: 'Dewas Soy Silo Lot (MP, India)',
    vertical: 'soy',
    hsCode: '1201.90',
    lat: 22.968421,
    lng: 76.342815,
    areaHa: 8.4,
    country: 'India',
    riskTier: 'Low Risk (Art. 13)',
    verdict: 'proceed',
    ndviDelta: '+0.02 (Stable)',
    wdpaOverlap: 'None detected',
    summary: 'Parcel shows consistent pre-2020 annual cropland history. Closed polygon required because area > 4 ha.',
    checklist: ['Collect MP Khasra/Khatauni extract', 'Attach ProTerra Identity-Preserved silo receipt', 'Export RFC 7946 GeoJSON polygon'],
  },
  {
    id: 'pre-wood',
    label: 'Indore Timber Parcel 9 (MP, India)',
    vertical: 'wood',
    hsCode: '9403.60',
    lat: 22.435104,
    lng: 75.615291,
    areaHa: 5.8,
    country: 'India',
    riskTier: 'Low Risk (Art. 13)',
    verdict: 'review',
    ndviDelta: '-0.17 (Thinning Alert)',
    wdpaOverlap: 'None detected',
    summary: 'NDVI drop exceeds review threshold between Dec 2020 and Dec 2026. Verify MP Forest Dept. felling/transit pass before buying.',
    checklist: ['Confirm selective plantation thinning vs clearing', 'Verify MP Forest Dept. Transit Pass serial', 'Hold consignment until auditor sign-off'],
  },
  {
    id: 'pre-rubber',
    label: 'Kottayam ISNR Rubber (Kerala, India)',
    vertical: 'rubber',
    hsCode: '4001.22',
    lat: 9.712604,
    lng: 76.683118,
    areaHa: 4.9,
    country: 'India',
    riskTier: 'Low Risk (Art. 13)',
    verdict: 'proceed',
    ndviDelta: '-0.02 (Stable)',
    wdpaOverlap: 'None detected',
    summary: 'Mature rubber stand confirmed across monsoon clouds using Sentinel-1 SAR backscatter cross-check.',
    checklist: ['Link Rubber Board dealer licence', 'Attach Kerala tax receipt & KSPCB consent', 'Include closed 5-vertex WGS 84 polygon'],
  },
  {
    id: 'pre-cocoa',
    label: 'Mono Basin Cocoa Plot (Benin)',
    vertical: 'cocoa',
    hsCode: '1801.00',
    lat: 6.638714,
    lng: 1.716712,
    areaHa: 4.3,
    country: 'Benin',
    riskTier: 'Standard Risk (Art. 11)',
    verdict: 'review',
    ndviDelta: '-0.01 (Cloud >30%)',
    wdpaOverlap: 'None detected',
    summary: 'Standard-risk country requires full Art. 10/11 due diligence plus cloud-free SAR pass prior to EU placement.',
    checklist: ['Wait for secondary Sentinel-1 SAR pass', 'Verify cooperative member roster & child-labour attestation', 'Complete Art. 11 risk mitigation statement'],
  },
];

export interface SharkReExportLot {
  id: string;
  parentDds: string;
  vertical: SharkVerticalId;
  euPort: string;
  euOperator: string;
  incomingMt: number;
  allocatedMt: number;
  remainingMt: number;
  taricCode: string;
  customsRef: string;
  status: 'allocated' | 'partial' | 'pending_ref';
  downstreamBuyer: string;
}

export const SHARK_REEXPORT_LOTS: SharkReExportLot[] = [
  {
    id: 'rex-1',
    parentDds: 'DDS-SHK-2026-041',
    vertical: 'soy',
    euPort: 'Hamburg, DE',
    euOperator: 'Nordic AgriFeed GmbH',
    incomingMt: 48.0,
    allocatedMt: 32.0,
    remainingMt: 16.0,
    taricCode: 'Y188 / C716',
    customsRef: 'DE-HAM-26-4410',
    status: 'partial',
    downstreamBuyer: 'Bavaria Feed Mills AG (DE)',
  },
  {
    id: 'rex-2',
    parentDds: 'DDS-SHK-2026-033',
    vertical: 'rubber',
    euPort: 'Rotterdam, NL',
    euOperator: 'Rheinland Elastomers AG',
    incomingMt: 21.0,
    allocatedMt: 21.0,
    remainingMt: 0.0,
    taricCode: 'Y196 / C716',
    customsRef: 'NL-RTM-26-8832',
    status: 'allocated',
    downstreamBuyer: 'Stuttgart Tire Compounding GmbH (DE)',
  },
  {
    id: 'rex-3',
    parentDds: 'DDS-SHK-2026-024',
    vertical: 'cocoa',
    euPort: 'Antwerp, BE',
    euOperator: 'Antwerp Cacao Trading NV',
    incomingMt: 25.0,
    allocatedMt: 0.0,
    remainingMt: 25.0,
    taricCode: 'C718 (Pending)',
    customsRef: 'BE-ANR-26-1094',
    status: 'pending_ref',
    downstreamBuyer: 'Flanders Chocolatier NV (BE)',
  },
];

export interface SharkWatchAlert {
  id: string;
  timestamp: string;
  vertical: SharkVerticalId;
  plotName: string;
  sensor: 'Sentinel-2 Optical' | 'Sentinel-1 SAR' | 'WDPA Buffer Scan' | 'TRACES Pre-Flight';
  severity: 'clear' | 'attention' | 'queued';
  message: string;
  shipmentId: string;
}

export const SHARK_WATCH_ALERTS: SharkWatchAlert[] = [
  { id: 'wa-1', timestamp: '2026-12-17 14:15 UTC', vertical: 'cocoa', plotName: 'Mono Basin Cocoa Plot — Lokossa', sensor: 'Sentinel-1 SAR', severity: 'queued', message: 'Optical cloud cover 38.4% exceeded threshold. Next SAR ascending pass queued automatically.', shipmentId: 'shk-ship-cocoa' },
  { id: 'wa-2', timestamp: '2026-12-14 11:08 UTC', vertical: 'wood', plotName: 'Satpura Agro-Forestry Parcel 9', sensor: 'Sentinel-2 Optical', severity: 'attention', message: 'NDVI drop (-0.17) vs Dec 2020 baseline detected. Routed to Shark auditor inbox for transit pass check.', shipmentId: 'shk-ship-wood' },
  { id: 'wa-3', timestamp: '2026-12-16 06:22 UTC', vertical: 'coffee', plotName: 'Kushalnagar Robusta Growers', sensor: 'WDPA Buffer Scan', severity: 'clear', message: 'Zero overlap with protected areas or indigenous forest buffers detected.', shipmentId: 'shk-ship-coffee' },
  { id: 'wa-4', timestamp: '2026-12-12 09:15 UTC', vertical: 'soy', plotName: 'Malwa Soy Collective — Plot A', sensor: 'TRACES Pre-Flight', severity: 'clear', message: 'Closed 5-vertex RFC 7946 GeoJSON validated (0 blocking errors, 1.84 KB).', shipmentId: 'shk-ship-soy' },
];

export interface SharkInboxItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: 'high' | 'medium' | 'info';
  tag: string;
}

export const SHARK_ACTION_INBOX: SharkInboxItem[] = [
  {
    id: 'inb-1',
    title: 'Parcel 9 thinning review open',
    detail: 'Solid Wood & Furniture (Indore) · NDVI delta -0.17 requires auditor sign-off.',
    href: '/shark/farmers?plot=shk-wood-2',
    severity: 'high',
    tag: 'Wood',
  },
  {
    id: 'inb-2',
    title: 'Secondary SAR pass queued',
    detail: 'West Africa Cocoa (Lokossa, Benin) · Optical scene cloud cover at 38.4%.',
    href: '/shark/autonomous',
    severity: 'medium',
    tag: 'Cocoa',
  },
  {
    id: 'inb-3',
    title: '3 DDS packages ready for EU handoff',
    detail: 'Soy, Rubber & Shade Coffee pass all 6 EUDR gates and TRACES GeoJSON checks.',
    href: '/shark/dds',
    severity: 'info',
    tag: 'DDS',
  },
];

export function getSharkPlotsForShipment(shipmentId: string): SharkPlot[] {
  return SHARK_PLOTS.filter((p) => p.shipmentId === shipmentId);
}

export function getSharkShipmentById(id: string): SharkShipment | undefined {
  return SHARK_SHIPMENTS.find((s) => s.id === id || s.reference_number === id);
}

export function buildSharkPassportData(shipment: SharkShipment) {
  const plots = getSharkPlotsForShipment(shipment.id);
  const geojson = {
    type: 'FeatureCollection' as const,
    features: plots.map((p) => ({
      type: 'Feature' as const,
      properties: {
        name: p.farmer_name,
        area_ha: p.land_area_hectares,
        country: p.countryCode,
        commodity: p.crop_type,
        satellite_status: p.satellite_status,
      },
      geometry: p.geometry_geojson,
    })),
  };

  return {
    is_demo_preview: true,
    reference_number: shipment.reference_number,
    traces_reference_number: null,
    status: shipment.status === 'ready' ? 'compliant' : shipment.status === 'review' ? 'risk' : 'pending',
    lifecycle_status: shipment.lifecycle_status,
    version: '1.0',
    hs_code: shipment.hs_code,
    commodity: shipment.commodity,
    harvest_period: shipment.harvest_period,
    country_risk_checked_at: shipment.country_risk_checked_at,
    net_mass_kg: shipment.net_mass_kg,
    invoice_number: shipment.invoice_number,
    buyer_name: shipment.buyer_name,
    buyer_country: shipment.buyer_country,
    created_at: shipment.created_at,
    xml_content: null,
    xml_kind: 'handoff_summary' as const,
    operator: {
      company_name: SHARK_BRAND.name,
      location: shipment.origin_region,
      eori: null,
    },
    farmers: plots.map((p) => ({
      id: p.id,
      farmer_name: p.farmer_name,
      village: p.village,
      district: p.district,
      state: `${p.state}, ${p.country}`,
      gps_latitude: p.gps_latitude,
      gps_longitude: p.gps_longitude,
      land_area_hectares: p.land_area_hectares,
      satellite_status: p.satellite_status,
      deforestation_detected: p.deforestation_detected,
      satellite_checked_at: p.satellite_checked_at,
      harvest_period: p.harvest_period,
      legality_status: p.legality_status,
      original_geometry_note: p.original_geometry_note,
      geometry_geojson: p.geometry_geojson,
      crop_type: p.crop_type,
      satellite_evidence: p.satellite_evidence,
    })),
    geojson,
    audit_seal: {
      sha256Hash: shipment.sha256_hash,
      sealedAt: shipment.created_at,
      retentionUntil: shipment.retention_until,
      regulation: 'Regulation (EU) 2023/1115 (Preview)',
      plotCount: plots.length,
    },
    traceability_chain: {
      coveragePct: 100,
      linkedPlotsCount: plots.length,
      unverifiedMixedKg: 0,
      stages: shipment.traceability_stages,
    },
    legality_evidence: shipment.legality_evidence,
  };
}
