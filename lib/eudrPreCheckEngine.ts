// lib/eudrPreCheckEngine.ts
// Pure, deterministic EUDR Pre-Check Engine powering eudr.naturexpress.in/check
// Reuses NatureXpress's production TRACES NT validator, GIS auto-healer, and Indian input normalizer.

import Papa from 'papaparse';
import {
  autoHealGeometry,
  buildEudrGeoJSON,
  computeCentroid,
  computePolygonAreaHectares,
  hasPolygonSelfIntersection,
  parseGeoJSONText,
  parseKMLText,
  requiresPolygon,
  validateGeoJsonForTraces,
  type EUDRGeometry,
  type GeoJSONMultiPolygon,
  type GeoJSONPolygon,
} from './geojsonUtils';
import {
  detectOverlappingPolygons,
  unkinkSelfIntersectingPolygon,
  type SpatialOverlapIssue,
} from './spatialPowerTools';
import {
  normalizeCoordinatePair,
  parseAreaToHectares,
} from './eudrInputNormalizer';

export const MAX_FREE_PLOTS = 5;

export type EudrCommodity =
  | 'coffee'
  | 'cocoa'
  | 'rubber'
  | 'wood'
  | 'soy'
  | 'palm_oil'
  | 'cattle';

export const EUDR_COMMODITIES: Array<{ id: EudrCommodity; label: string; hsHint: string }> = [
  { id: 'coffee', label: 'Coffee', hsHint: 'HS 0901' },
  { id: 'cocoa', label: 'Cocoa', hsHint: 'HS 1801' },
  { id: 'rubber', label: 'Rubber', hsHint: 'HS 4001' },
  { id: 'wood', label: 'Wood / Timber', hsHint: 'HS 4401–4421' },
  { id: 'soy', label: 'Soy', hsHint: 'HS 1201' },
  { id: 'palm_oil', label: 'Palm Oil', hsHint: 'HS 1511' },
  { id: 'cattle', label: 'Cattle', hsHint: 'HS 0102' },
];

export type PreCheckSeverity = 'error' | 'warning' | 'info';

export type PreCheckIssueCode =
  | 'LOW_DECIMAL_PRECISION'
  | 'SWAPPED_LAT_LNG'
  | 'UTM_COORDS'
  | 'DMS_CONVERTED'
  | 'INVALID_COORDS'
  | 'SELF_INTERSECTION'
  | 'RING_OPEN'
  | 'POLYGON_HOLE_DETECTED'
  | 'PRECISION_COLLAPSE_RISK'
  | 'ZERO_AREA_POLYGON'
  | 'POINT_OVER_4HA'
  | 'POINT_MISSING_AREA'
  | 'OVERLAPPING_PLOTS'
  | 'DUPLICATE_COORDS'
  | 'INVALID_COUNTRY'
  | 'PAYLOAD_TOO_LARGE'
  | 'VERTEX_LIMIT_EXCEEDED'
  | 'WDPA_CORE_OVERLAP'
  | 'DEFORESTATION_ALERT'
  | 'AREA_UNIT_CONVERTED';

export interface PreCheckIssue {
  plotIndex: number; // -1 for collection-level
  plotName: string;
  severity: PreCheckSeverity;
  code: PreCheckIssueCode;
  title: string;
  message: string;
  fixable: boolean;
  regulationRef?: string;
}

export interface SatelliteScreenResult {
  status: 'clear' | 'alert' | 'protected_area' | 'pending' | 'unavailable';
  provider: 'sentinel-live' | 'wdpa-local' | 'unconfigured';
  jrc2020RiskCategory?:
    | 'non_forest_or_agroforestry'
    | 'intact_tree_cover'
    | 'deforestation_alert'
    | 'insufficient_data';
  ndvi2020?: number | null;
  ndviCurrent?: number | null;
  protectedAreaFlagged: boolean;
  protectedAreaName?: string;
  protectedAreaSeverity?: 'none' | 'buffer' | 'core';
  summary: string;
  baselineWindow?: string;
  currentWindow?: string;
  visualBaselineUrl?: string;
  visualCurrentUrl?: string;
}

export interface PreCheckPlot {
  id: string;
  name: string;
  geometry: EUDRGeometry;
  areaHa: number;
  country: string;
  /** Minimum decimal places observed in the raw user input (before any rounding/healing) */
  rawMinDecimals: number;
  /** Preserved raw area unit note if converted from acres/cents/gunthas */
  areaNote?: string;
  /** Raw flags captured during parsing */
  flags?: {
    swappedOnParse?: boolean;
    dmsOnParse?: boolean;
    utmOnParse?: boolean;
    openRingOnParse?: boolean;
    selfIntersectingOnParse?: boolean;
  };
  satellite?: SatelliteScreenResult;
}

export interface ScorePillar {
  key: 'geometry' | 'precision' | 'article9' | 'deforestation';
  label: string;
  score: number;
  maxScore: number;
  status: 'pass' | 'warn' | 'fail' | 'pending';
  note: string;
}

export interface IndependentScoreCard {
  key: 'geometry' | 'regulatory' | 'evidence';
  label: string;
  score: number; // 0..100 independently
  status: 'pass' | 'review' | 'blocked';
  note: string;
}

export interface EvidenceChecklistItem {
  id: string;
  label: string;
  status: 'present' | 'missing' | 'unverified';
  detail: string;
}

export type EnvironmentalStatus =
  | 'not_checked'
  | 'wdpa_clear_pending_satellite'
  | 'clear_live'
  | 'alert'
  | 'protected_area';

export interface PreCheckReport {
  overallScore: number; // kept for backward-compat summary (= lowest of geometry/regulatory)
  grade: 'A' | 'B' | 'C' | 'F';
  verdict:
    | 'Geometry Valid — Further Review Required'
    | 'Minor Data Warnings'
    | 'Needs Fixes'
    | 'Blocked — Critical Issues';
  commodity: EudrCommodity;
  independentScores: IndependentScoreCard[];
  environmentalStatus: EnvironmentalStatus;
  environmentalLabel: string;
  hardBlockers: string[];
  evidenceChecklist: EvidenceChecklistItem[];
  plotCount: number;
  totalAreaHa: number;
  vertexCount: number;
  byteSize: number;
  errorCount: number;
  warningCount: number;
  pillars: ScorePillar[];
  issues: PreCheckIssue[];
  overlaps: SpatialOverlapIssue[];
  plotStatuses: Array<'ready' | 'warning' | 'error'>;
  geoJson: {
    type: 'FeatureCollection';
    features: Array<{
      type: 'Feature';
      properties: Record<string, string | number>;
      geometry: EUDRGeometry;
    }>;
  };
}

/** Count fractional decimal places in a number or numeric string */
export function countDecimalPlaces(val: number | string | null | undefined): number {
  if (val === null || val === undefined) return 0;
  const s = String(val).trim().replace(/[°NSEW,\s]/gi, '');
  if (!s || /e/i.test(s)) {
    const n = Number(val);
    if (!Number.isFinite(n)) return 0;
    const fixed = n.toFixed(10).replace(/0+$/, '');
    const dot = fixed.indexOf('.');
    return dot === -1 ? 0 : fixed.length - dot - 1;
  }
  const dot = s.indexOf('.');
  if (dot === -1) return 0;
  return s.slice(dot + 1).length;
}

/** Approximate ground accuracy in meters for a given decimal precision at the equator */
export function decimalPrecisionMeters(decimals: number): string {
  if (decimals >= 6) return '~0.11 m';
  if (decimals === 5) return '~1.1 m';
  if (decimals === 4) return '~11 m';
  if (decimals === 3) return '~111 m';
  if (decimals === 2) return '~1.1 km';
  if (decimals === 1) return '~11 km';
  return '~111 km';
}

function getMinDecimalsFromGeometry(geom: EUDRGeometry): number {
  const nums: number[] = [];
  if (geom.type === 'Point') {
    nums.push(geom.coordinates[0], geom.coordinates[1]);
  } else if (geom.type === 'Polygon') {
    geom.coordinates.forEach((ring) => ring.forEach(([x, y]) => nums.push(x, y)));
  } else if (geom.type === 'MultiPolygon') {
    geom.coordinates.forEach((poly) =>
      poly.forEach((ring) => ring.forEach(([x, y]) => nums.push(x, y)))
    );
  }
  if (nums.length === 0) return 0;
  return Math.min(...nums.map((n) => countDecimalPlaces(n)));
}

/** Inspect raw GeoJSON string without silently auto-closing rings or losing decimal precision */
export function parseRawGeoJsonForAudit(text: string, defaultCountry = 'IN'): PreCheckPlot[] {
  const parsed = JSON.parse(text);
  const rawFeatures: Array<{ properties?: Record<string, unknown>; geometry?: EUDRGeometry }> =
    parsed?.type === 'FeatureCollection'
      ? parsed.features || []
      : parsed?.type === 'Feature'
        ? [parsed]
        : parsed?.type && parsed?.coordinates
          ? [{ type: 'Feature', properties: {}, geometry: parsed }]
          : [];

  const plots: PreCheckPlot[] = [];
  rawFeatures.slice(0, MAX_FREE_PLOTS).forEach((feat, idx) => {
    const geom = feat?.geometry;
    if (!geom || (geom.type !== 'Point' && geom.type !== 'Polygon' && geom.type !== 'MultiPolygon')) {
      return;
    }
    const props = feat.properties || {};
    const name = String(
      props.ProducerName ||
        props.ProductionPlace ||
        props.farmer_name ||
        props.name ||
        props.Name ||
        `Plot #${idx + 1}`
    ).trim();
    const country = String(props.ProducerCountry || defaultCountry).trim().toUpperCase().slice(0, 2) || 'IN';
    const rawMinDecimals = getMinDecimalsFromGeometry(geom);

    let areaHa = Number(props.Area ?? props.area_ha ?? props.land_area_hectares ?? 0);
    if (!Number.isFinite(areaHa) || areaHa < 0) areaHa = 0;
    if (areaHa === 0 && geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      areaHa = computePolygonAreaHectares(geom.coordinates[0]);
    } else if (areaHa === 0 && geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      areaHa =
        Math.round(
          geom.coordinates.reduce((sum, p) => sum + computePolygonAreaHectares(p?.[0] || []), 0) * 100
        ) / 100;
    }

    let openRingOnParse = false;
    let selfIntersectingOnParse = false;
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      const r = geom.coordinates[0];
      if (r.length >= 2) {
        const f = r[0];
        const l = r[r.length - 1];
        if (f[0] !== l[0] || f[1] !== l[1]) openRingOnParse = true;
      }
      if (hasPolygonSelfIntersection(r)) selfIntersectingOnParse = true;
    }

    plots.push({
      id: `plot-${Date.now()}-${idx}`,
      name,
      geometry: geom,
      areaHa: Math.round(areaHa * 100) / 100,
      country,
      rawMinDecimals,
      flags: {
        openRingOnParse,
        selfIntersectingOnParse,
      },
    });
  });

  return plots;
}

/**
 * Parse messy CSV / TSV / pasted WhatsApp lines into PreCheckPlot[] (max 5 plots).
 * Handles:
 * - Standard headered CSV (name, lat, lng, area, country)
 * - Headerless rows ("Ramesh Estate, 12.421562, 75.738194, 3.2 acres")
 * - Bare coordinate pairs ("12.421562, 75.738194")
 * - Swapped Indian coordinates ("75.738194, 12.421562")
 * - DMS format ("12°25'17.6\"N, 75°44'17.5\"E")
 */
export function parseMessyCsvForAudit(
  rawText: string,
  defaultCountry = 'IN'
): { plots: PreCheckPlot[]; skippedRows: number; truncatedCount: number } {
  const trimmed = rawText.trim();
  if (!trimmed) return { plots: [], skippedRows: 0, truncatedCount: 0 };

  // Detect tab vs semicolon vs comma delimiter
  const firstLine = trimmed.split(/\r?\n/)[0] || '';
  const delimiter = firstLine.includes('\t')
    ? '\t'
    : firstLine.includes(';') && !firstLine.includes(',')
      ? ';'
      : ',';

  const parsed = Papa.parse<string[]>(trimmed, {
    delimiter,
    skipEmptyLines: 'greedy',
  });
  const rows = (parsed.data || []).filter((r) => r.some((cell) => String(cell ?? '').trim() !== ''));
  if (rows.length === 0) return { plots: [], skippedRows: 0, truncatedCount: 0 };

  const headerRow = rows[0].map((c) => String(c ?? '').trim().toLowerCase());
  const looksLikeHeader = headerRow.some((h) =>
    /(lat|lng|lon|longitude|latitude|name|farmer|plot|estate|area|hectare|acre|country)/.test(h)
  );

  let nameCol = -1;
  let latCol = -1;
  let lngCol = -1;
  let areaCol = -1;
  let countryCol = -1;
  let areaHeaderHint = '';

  const dataRows = looksLikeHeader ? rows.slice(1) : rows;
  if (looksLikeHeader) {
    headerRow.forEach((h, i) => {
      if (latCol === -1 && /\blat|latitude\b/.test(h)) latCol = i;
      else if (lngCol === -1 && /\blng|lon|longitude\b/.test(h)) lngCol = i;
      else if (nameCol === -1 && /\bname|farmer|plot|estate|producer|owner|id\b/.test(h)) nameCol = i;
      else if (areaCol === -1 && /\barea|size|ha|hectare|acre|cent|gunta|guntha\b/.test(h)) {
        areaCol = i;
        areaHeaderHint = h;
      } else if (countryCol === -1 && /\bcountry|iso|origin\b/.test(h)) countryCol = i;
    });
  }

  const plots: PreCheckPlot[] = [];
  let skippedRows = 0;

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i].map((c) => String(c ?? '').trim());
    let name = '';
    let rawLat = '';
    let rawLng = '';
    let rawArea = '';
    let country = defaultCountry;

    if (looksLikeHeader && latCol !== -1 && lngCol !== -1) {
      rawLat = row[latCol] || '';
      rawLng = row[lngCol] || '';
      name = nameCol !== -1 && row[nameCol] ? row[nameCol] : `Plot #${plots.length + 1}`;
      rawArea = areaCol !== -1 ? row[areaCol] || '' : '';
      country =
        countryCol !== -1 && row[countryCol]
          ? row[countryCol].toUpperCase().slice(0, 2)
          : defaultCountry;
    } else if (row.length === 2) {
      [rawLat, rawLng] = row;
      name = `Plot #${plots.length + 1}`;
    } else if (row.length >= 3) {
      // Heuristic: if col 0 looks numeric/coord, treat as [lat, lng, area/name]; else [name, lat, lng, area?]
      const col0IsNum = /^-?\d+(\.\d+)?$/.test(row[0].replace(/[°NSEW]/gi, ''));
      if (col0IsNum) {
        [rawLat, rawLng] = row;
        if (/^\d/.test(row[2])) rawArea = row[2];
        else name = row[2];
        name = name || `Plot #${plots.length + 1}`;
      } else {
        name = row[0] || `Plot #${plots.length + 1}`;
        rawLat = row[1] || '';
        rawLng = row[2] || '';
        rawArea = row[3] || '';
        if (row[4] && /^[A-Za-z]{2}$/.test(row[4])) country = row[4].toUpperCase();
      }
    } else {
      skippedRows++;
      continue;
    }

    const rawLatDec = countDecimalPlaces(rawLat);
    const rawLngDec = countDecimalPlaces(rawLng);
    const rawMinDecimals = Math.min(rawLatDec, rawLngDec);

    const coords = normalizeCoordinatePair(rawLat, rawLng);
    if (coords.latitude === null || coords.longitude === null) {
      // Still surface obviously invalid UTM numbers so the user sees why it failed
      const nLat = Number(rawLat.replace(/[^\d.-]/g, ''));
      const nLng = Number(rawLng.replace(/[^\d.-]/g, ''));
      if (Number.isFinite(nLat) && Number.isFinite(nLng) && (Math.abs(nLat) > 180 || Math.abs(nLng) > 90)) {
        plots.push({
          id: `csv-${Date.now()}-${i}`,
          name,
          geometry: { type: 'Point', coordinates: [nLng, nLat] },
          areaHa: 0,
          country,
          rawMinDecimals: 0,
          flags: { utmOnParse: true },
        });
        continue;
      }
      skippedRows++;
      continue;
    }

    const areaParsed = parseAreaToHectares(rawArea, areaHeaderHint);
    const areaHa = areaParsed.hectares ?? 0;

    // IMPORTANT: if coordinates were swapped in the raw CSV, keep them swapped in raw geometry
    // ONLY if we want auto-heal to show the fix! Actually store them in RFC 7946 [lng, lat] if swapped
    // and record `swappedOnParse: true` so the user gets BOTH an accurate map preview AND the warning!
    plots.push({
      id: `csv-${Date.now()}-${i}`,
      name,
      geometry: {
        type: 'Point',
        coordinates: [coords.longitude, coords.latitude],
      },
      areaHa: Math.round(areaHa * 100) / 100,
      country,
      rawMinDecimals: coords.parsedFromDms ? 6 : rawMinDecimals,
      areaNote: areaParsed.autoConverted
        ? `Auto-converted from ${rawArea} (${areaParsed.unitDetected}) → ${areaHa.toFixed(2)} ha`
        : undefined,
      flags: {
        swappedOnParse: coords.swapped,
        dmsOnParse: coords.parsedFromDms,
      },
    });
  }

  const truncatedCount = Math.max(0, plots.length - MAX_FREE_PLOTS);
  return {
    plots: plots.slice(0, MAX_FREE_PLOTS),
    skippedRows,
    truncatedCount,
  };
}

/** Parse KML string via existing parser, keeping raw precision metadata */
export function parseKmlForAudit(kmlText: string, defaultCountry = 'IN'): PreCheckPlot[] {
  const parsed = parseKMLText(kmlText);
  return parsed.slice(0, MAX_FREE_PLOTS).map((f, idx) => ({
    id: `kml-${Date.now()}-${idx}`,
    name: f.name,
    geometry: f.geometry,
    areaHa: f.areaHa,
    country: defaultCountry,
    rawMinDecimals: getMinDecimalsFromGeometry(f.geometry),
  }));
}

/** Evaluate plots into a complete, honest EUDR Assessment with 3 independent scores & hard blockers */
export function evaluatePreCheck(
  plots: PreCheckPlot[],
  defaultCountry = 'IN',
  commodity: EudrCommodity = 'coffee'
): PreCheckReport {
  const geoJson = {
    type: 'FeatureCollection' as const,
    features: plots.map((p) => {
      const props: Record<string, string | number> = {
        ProducerName: p.name,
        ProducerCountry: p.country || defaultCountry,
      };
      if (p.areaHa > 0) props.Area = p.areaHa;
      return {
        type: 'Feature' as const,
        properties: props,
        geometry: p.geometry,
      };
    }),
  };

  const tracesAudit = validateGeoJsonForTraces(geoJson);
  const overlaps =
    plots.length >= 2
      ? detectOverlappingPolygons(plots.map((p) => ({ name: p.name, geometry: p.geometry })))
      : [];

  const issues: PreCheckIssue[] = [];

  // Map TRACES NT audit issues into rich user-friendly PreCheckIssue items
  tracesAudit.issues.forEach((t) => {
    // EUDR Article 9 exception: Cattle establishments use Point geolocation regardless of area
    if (commodity === 'cattle' && t.code === 'POINT_OVER_4HA') {
      issues.push({
        plotIndex: t.featureIndex,
        plotName: t.featureName,
        severity: 'info',
        code: t.code,
        title: 'Cattle Establishment Point Permitted',
        message:
          'Under EUDR Art. 9, cattle establishments may use a single geolocation point even above 4 ha (unlike crop/wood plots). Confirm all establishments where cattle were kept are included.',
        fixable: false,
        regulationRef: 'EUDR Art. 9(1)(d) · Cattle',
      });
      return;
    }

    const titleMap: Record<string, { title: string; fixable: boolean; ref: string }> = {
      SWAPPED_LAT_LNG: {
        title: 'Swapped Latitude / Longitude Order',
        fixable: true,
        ref: 'RFC 7946 §3.1.1',
      },
      UTM_COORDS: {
        title: 'Projected UTM Coordinates Detected',
        fixable: true,
        ref: 'EUDR Art. 9 · EPSG:4326',
      },
      POINT_OVER_4HA: {
        title: 'Plot > 4 ha Requires a Polygon',
        fixable: false,
        ref: 'EUDR Art. 2(28) / Art. 9',
      },
      POINT_MISSING_AREA: {
        title: 'Point Missing Area Property (4 ha Trap)',
        fixable: false,
        ref: 'TRACES NT V4 Spec',
      },
      POLYGON_HOLE_DETECTED: {
        title: 'Internal Polygon Hole Detected',
        fixable: true,
        ref: 'TRACES NT Geometry Spec',
      },
      RING_OPEN: {
        title: 'Open Polygon Ring',
        fixable: true,
        ref: 'RFC 7946 §3.1.6',
      },
      SELF_INTERSECTION: {
        title: 'Self-Intersecting Polygon ("Bow-Tie")',
        fixable: true,
        ref: 'TRACES NT Topology Rule',
      },
      PRECISION_COLLAPSE_RISK: {
        title: '6-Decimal Truncation Collapse Risk',
        fixable: true,
        ref: 'TRACES NT Precision Rule',
      },
      INVALID_COUNTRY: {
        title: 'Invalid ISO-2 Country Code',
        fixable: true,
        ref: 'ISO 3166-1 alpha-2',
      },
      PAYLOAD_TOO_LARGE: {
        title: 'File Exceeds 25 MB TRACES Limit',
        fixable: false,
        ref: 'TRACES NT Upload Limit',
      },
      VERTEX_LIMIT_EXCEEDED: {
        title: 'Approaching 1M Vertex Ceiling',
        fixable: true,
        ref: 'TRACES NT Upload Limit',
      },
    };
    const meta = titleMap[t.code] || { title: t.code, fixable: false, ref: 'EUDR Art. 9' };
    issues.push({
      plotIndex: t.featureIndex,
      plotName: t.featureName,
      severity: t.severity,
      code: t.code as PreCheckIssueCode,
      title: meta.title,
      message: t.message,
      fixable: meta.fixable,
      regulationRef: meta.ref,
    });
  });

  // Per-plot extra checks: raw decimal precision, parse-time swaps, zero-area polygons, DMS info, satellite/WDPA
  const seenCoords = new Map<string, number>();

  plots.forEach((p, idx) => {
    if (p.rawMinDecimals < 6 && !p.flags?.utmOnParse) {
      const approx = decimalPrecisionMeters(p.rawMinDecimals);
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: p.rawMinDecimals <= 3 ? 'error' : 'warning',
        code: 'LOW_DECIMAL_PRECISION',
        title: `Missing 6-Decimal Precision (${p.rawMinDecimals} decimals)`,
        message: `EU TRACES NT requires at least 6 decimal digits (~${approx} grid spacing at ${p.rawMinDecimals} decimals). Do NOT pad trailing zeros — re-capture with a high-accuracy GPS receiver.`,
        fixable: false,
        regulationRef: 'EU 2023/1115 Art. 2(28) · 6-Decimal Rule',
      });
    }

    if (p.flags?.swappedOnParse) {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'warning',
        code: 'SWAPPED_LAT_LNG',
        title: 'Auto-Detected Swapped Lat/Lng on Import',
        message: `Input coordinates appeared in [lng, lat] order for India and were auto-aligned for map preview. Confirm the pin sits on the correct farm before exporting.`,
        fixable: true,
        regulationRef: 'RFC 7946 §3.1.1',
      });
    }

    if (p.flags?.dmsOnParse) {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'info',
        code: 'DMS_CONVERTED',
        title: 'Converted DMS to Decimal Degrees',
        message: `Converted degrees-minutes-seconds coordinates to WGS 84 decimal degrees.`,
        fixable: false,
        regulationRef: 'WGS 84 / EPSG:4326',
      });
    }

    if (p.areaNote) {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'info',
        code: 'AREA_UNIT_CONVERTED',
        title: 'Local Land Unit Converted to Hectares',
        message: p.areaNote,
        fixable: false,
        regulationRef: 'EUDR Metric Units',
      });
    }

    if (p.geometry.type === 'Polygon' && computePolygonAreaHectares(p.geometry.coordinates[0]) <= 0) {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'error',
        code: 'ZERO_AREA_POLYGON',
        title: 'Zero-Area / Collapsed Polygon',
        message: 'Polygon vertices are collinear or identical — EU TRACES NT rejects zero-area polygons.',
        fixable: false,
        regulationRef: 'TRACES NT Geometry Spec',
      });
    }

    // Duplicate centroid check (~11 m)
    const c = computeCentroid(p.geometry);
    if (Number.isFinite(c.lat) && Number.isFinite(c.lng) && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180) {
      const key = `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`;
      const prevIdx = seenCoords.get(key);
      if (prevIdx !== undefined) {
        issues.push({
          plotIndex: idx,
          plotName: p.name,
          severity: 'warning',
          code: 'DUPLICATE_COORDS',
          title: 'Duplicate Plot Coordinates',
          message: `Shares near-identical coordinates (<11 m) with "${plots[prevIdx].name}". Verify farmers are not double-counted.`,
          fixable: false,
          regulationRef: 'EUDR Art. 9 Traceability',
        });
      } else {
        seenCoords.set(key, idx);
      }
    }

    // Satellite / WDPA flags
    if (p.satellite?.protectedAreaFlagged) {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'error',
        code: 'WDPA_CORE_OVERLAP',
        title: 'Protected Forest / Biosphere Reserve Overlap',
        message: `Plot overlaps ${p.satellite.protectedAreaName || 'a protected biosphere zone'}. Export risk is critical under EUDR legality rules.`,
        fixable: false,
        regulationRef: 'EUDR Art. 3(b) · WDPA',
      });
    } else if (p.satellite?.status === 'alert' || p.satellite?.jrc2020RiskCategory === 'deforestation_alert') {
      issues.push({
        plotIndex: idx,
        plotName: p.name,
        severity: 'error',
        code: 'DEFORESTATION_ALERT',
        title: 'Post-Dec 2020 Canopy Loss Alert',
        message: p.satellite.summary || 'Satellite screening detected potential tree-cover loss after December 31, 2020.',
        fixable: false,
        regulationRef: 'EUDR Art. 2(13) · Dec 31, 2020 Cutoff',
      });
    }
  });

  // Overlapping polygon issues
  overlaps.forEach((o) => {
    issues.push({
      plotIndex: o.indexA,
      plotName: `${o.nameA} ↔ ${o.nameB}`,
      severity: 'warning',
      code: 'OVERLAPPING_PLOTS',
      title: 'Overlapping Neighboring Polygons',
      message: `${o.message} Double-counted boundaries trigger EU buyer audit queries.`,
      fixable: false,
      regulationRef: 'EUDR Art. 9 Integrity',
    });
  });

  const errorIssues = issues.filter((i) => i.severity === 'error');
  const warningIssues = issues.filter((i) => i.severity === 'warning');

  // ── 3 Independent Scores (NEVER blend geometry, regulatory & deforestation!) ─
  const geoErrors = issues.filter(
    (i) =>
      i.severity === 'error' &&
      ['SELF_INTERSECTION', 'RING_OPEN', 'POLYGON_HOLE_DETECTED', 'PRECISION_COLLAPSE_RISK', 'ZERO_AREA_POLYGON'].includes(
        i.code
      )
  );
  const regErrors = issues.filter(
    (i) =>
      i.severity === 'error' &&
      ['UTM_COORDS', 'INVALID_COORDS', 'SWAPPED_LAT_LNG', 'LOW_DECIMAL_PRECISION', 'POINT_OVER_4HA', 'PAYLOAD_TOO_LARGE', 'VERTEX_LIMIT_EXCEEDED'].includes(
        i.code
      )
  );
  const regWarnings = issues.filter(
    (i) =>
      i.severity === 'warning' &&
      ['LOW_DECIMAL_PRECISION', 'SWAPPED_LAT_LNG', 'POINT_MISSING_AREA', 'INVALID_COUNTRY', 'DUPLICATE_COORDS'].includes(
        i.code
      )
  );

  // Geometry Quality (0..100 independently)
  let geomPct = 100;
  geomPct -= geoErrors.length * 40;
  geomPct -= overlaps.length * 15;
  geomPct = Math.max(0, Math.min(100, geomPct));
  const geomStatus: IndependentScoreCard['status'] =
    geoErrors.length > 0 ? 'blocked' : overlaps.length > 0 ? 'review' : 'pass';

  // Regulatory Data Completeness (0..100 independently)
  let regPct = 100;
  regPct -= regErrors.length * 30;
  regPct -= regWarnings.length * 10;
  regPct = Math.max(0, Math.min(100, regPct));
  const regStatus: IndependentScoreCard['status'] =
    regErrors.length > 0 ? 'blocked' : regWarnings.length > 0 ? 'review' : 'pass';

  // Environmental Screening Status (strictly independent — never a fake green stamp)
  const satResults = plots.map((p) => p.satellite).filter((s): s is SatelliteScreenResult => Boolean(s));
  let environmentalStatus: EnvironmentalStatus = 'not_checked';
  let environmentalLabel = 'Not Checked — Screen Required';
  if (satResults.length > 0) {
    if (satResults.some((s) => s.protectedAreaFlagged)) {
      environmentalStatus = 'protected_area';
      environmentalLabel = 'Blocked — WDPA Protected Reserve Overlap';
    } else if (satResults.some((s) => s.status === 'alert')) {
      environmentalStatus = 'alert';
      environmentalLabel = 'Review Required — Post-2020 Canopy Alert';
    } else if (satResults.every((s) => s.status === 'clear' && s.provider === 'sentinel-live')) {
      environmentalStatus = 'clear_live';
      environmentalLabel = 'No Alert Detected (Sentinel Live · Not Legal Certification)';
    } else {
      environmentalStatus = 'wdpa_clear_pending_satellite';
      environmentalLabel = 'WDPA Clear · Satellite Pass Pending';
    }
  }

  // Evidence Completeness Checklist (honest view of what geolocation alone CANNOT prove)
  const allNamed = plots.length > 0 && plots.every((p) => p.name && !/^Plot #\d+$/i.test(p.name));
  const allCountry = plots.length > 0 && plots.every((p) => /^[A-Z]{2}$/.test(p.country || ''));
  const allArea = plots.length > 0 && plots.every((p) => p.areaHa > 0);
  const forestVerified = environmentalStatus === 'clear_live';

  const evidenceChecklist: EvidenceChecklistItem[] = [
    {
      id: 'producer',
      label: 'Producer / Plot Identity',
      status: allNamed ? 'present' : 'missing',
      detail: allNamed ? 'Named plots supplied' : 'Some plots use generic labels — verify farmer/estate names',
    },
    {
      id: 'country',
      label: 'Production Country (ISO-2)',
      status: allCountry ? 'present' : 'missing',
      detail: allCountry ? 'Valid ISO 3166-1 alpha-2 codes present' : 'Set valid 2-letter origin country code',
    },
    {
      id: 'area',
      label: 'Declared Plot Area (ha)',
      status: allArea ? 'present' : 'missing',
      detail: allArea ? 'All plots include numeric area' : 'Missing area triggers TRACES 4.0 ha default on Points',
    },
    {
      id: 'forest',
      label: 'Dec 31, 2020 Forest-Cover Screening',
      status:
        environmentalStatus === 'clear_live'
          ? 'present'
          : environmentalStatus === 'not_checked'
            ? 'unverified'
            : 'unverified',
      detail: environmentalLabel,
    },
    {
      id: 'production_period',
      label: 'Production Date / Harvest Period',
      status: 'missing',
      detail: 'Not included in geolocation files — required for DDS',
    },
    {
      id: 'legality',
      label: 'Land Tenure & Legality Evidence',
      status: 'missing',
      detail: 'EUDR Art. 3(b) requires separate proof of legal production',
    },
  ];
  const presentEvidence = evidenceChecklist.filter((c) => c.status === 'present').length;
  const evidencePct = Math.round((presentEvidence / evidenceChecklist.length) * 100);
  const evidenceStatus: IndependentScoreCard['status'] = forestVerified && allNamed && allArea ? 'review' : 'review';

  const independentScores: IndependentScoreCard[] = [
    {
      key: 'geometry',
      label: 'Geometry Quality',
      score: geomPct,
      status: geomStatus,
      note:
        geoErrors.length > 0
          ? `${geoErrors.length} blocking topology error(s)`
          : overlaps.length > 0
            ? `${overlaps.length} plot overlap(s) to review`
            : 'Rings closed, no self-intersections',
    },
    {
      key: 'regulatory',
      label: 'Regulatory Format',
      score: regPct,
      status: regStatus,
      note:
        regErrors.length > 0
          ? `${regErrors.length} mandatory TRACES rule blocker(s)`
          : regWarnings.length > 0
            ? `${regWarnings.length} format/precision warning(s)`
            : 'Passes format, CRS & 4 ha rule',
    },
    {
      key: 'evidence',
      label: 'Evidence Completeness',
      score: evidencePct,
      status: evidenceStatus,
      note: `${presentEvidence}/${evidenceChecklist.length} DDS items verified`,
    },
  ];

  // Hard blockers list (never hidden inside an average)
  const hardBlockers: string[] = [];
  if (geoErrors.length > 0) {
    hardBlockers.push(`Invalid geometry (${geoErrors.length}): TRACES NT will reject until fixed.`);
  }
  if (regErrors.some((i) => i.code === 'POINT_OVER_4HA')) {
    hardBlockers.push('Plot > 4 ha submitted as a Point — polygon boundary required.');
  }
  if (regErrors.some((i) => i.code === 'LOW_DECIMAL_PRECISION')) {
    hardBlockers.push('Coordinates below 6 decimal digits — re-capture in field (do not pad zeros).');
  }
  if (environmentalStatus === 'protected_area' || environmentalStatus === 'alert') {
    hardBlockers.push(environmentalLabel);
  }

  // Backward-compatible pillar summary for existing UI components
  const overallScore = Math.min(geomPct, regPct);

  const hasCriticalError = errorIssues.length > 0;
  const grade: PreCheckReport['grade'] =
    hardBlockers.length > 0 || overallScore < 65
      ? 'F'
      : hasCriticalError || overallScore < 75
        ? 'C'
        : warningIssues.length > 0 || !forestVerified
          ? 'B'
          : 'A';

  const verdict: PreCheckReport['verdict'] =
    hardBlockers.length > 0
      ? 'Blocked — Critical Issues'
      : hasCriticalError
        ? 'Needs Fixes'
        : warningIssues.length > 0
          ? 'Minor Data Warnings'
          : 'Geometry Valid — Further Review Required';

  const plotStatuses: Array<'ready' | 'warning' | 'error'> = plots.map((_, idx) => {
    const plotIssues = issues.filter((i) => i.plotIndex === idx);
    if (plotIssues.some((i) => i.severity === 'error')) return 'error';
    if (plotIssues.some((i) => i.severity === 'warning')) return 'warning';
    return 'ready';
  });

  const pillars: ScorePillar[] = [
    {
      key: 'geometry',
      label: 'Geometry & Topology',
      score: Math.round((geomPct / 100) * 35),
      maxScore: 35,
      status: geomStatus === 'pass' ? 'pass' : geomStatus === 'review' ? 'warn' : 'fail',
      note: independentScores[0].note,
    },
    {
      key: 'precision',
      label: 'Coordinate Precision & CRS',
      score: Math.round((regPct / 100) * 25),
      maxScore: 25,
      status: regStatus === 'pass' ? 'pass' : regStatus === 'review' ? 'warn' : 'fail',
      note: independentScores[1].note,
    },
    {
      key: 'article9',
      label: 'EUDR Art. 9 & Evidence',
      score: Math.round((evidencePct / 100) * 20),
      maxScore: 20,
      status: presentEvidence >= 4 ? 'pass' : 'warn',
      note: independentScores[2].note,
    },
    {
      key: 'deforestation',
      label: 'Dec 2020 Forest-Cover Flag',
      score:
        environmentalStatus === 'clear_live'
          ? 20
          : environmentalStatus === 'protected_area' || environmentalStatus === 'alert'
            ? 0
            : environmentalStatus === 'wdpa_clear_pending_satellite'
              ? 14
              : 0,
      maxScore: 20,
      status:
        environmentalStatus === 'clear_live'
          ? 'pass'
          : environmentalStatus === 'protected_area' || environmentalStatus === 'alert'
            ? 'fail'
            : 'pending',
      note: environmentalLabel,
    },
  ];

  const totalAreaHa =
    Math.round(plots.reduce((sum, p) => sum + (Number.isFinite(p.areaHa) ? p.areaHa : 0), 0) * 100) /
    100;

  return {
    overallScore,
    grade,
    verdict,
    commodity,
    independentScores,
    environmentalStatus,
    environmentalLabel,
    hardBlockers,
    evidenceChecklist,
    plotCount: plots.length,
    totalAreaHa,
    vertexCount: tracesAudit.vertexCount,
    byteSize: tracesAudit.byteSize,
    errorCount: errorIssues.length,
    warningCount: warningIssues.length,
    pillars,
    issues,
    overlaps,
    plotStatuses,
    geoJson,
  };
}

/** 1-Click Auto-Heal across all plots (unkinks bow-ties, fixes swaps/UTM, closes rings, strips holes, RFC 7946 CCW) */
export function autoHealPreCheckPlots(
  plots: PreCheckPlot[],
  defaultCountry = 'IN'
): { healedPlots: PreCheckPlot[]; fixesApplied: string[]; exportGeoJson: ReturnType<typeof buildEudrGeoJSON> } {
  const applied = new Set<string>();

  const healedPlots: PreCheckPlot[] = plots.map((p) => {
    const res = autoHealGeometry(p.geometry, 43, p.areaHa > 0 ? p.areaHa : undefined);
    res.fixesApplied.forEach((f) => applied.add(f));
    let finalGeom: EUDRGeometry = res.geometry;

    if (
      finalGeom.type === 'Polygon' &&
      (p.flags?.selfIntersectingOnParse ||
        res.fixesApplied.some((f) => f.toLowerCase().includes('self-intersect')))
    ) {
      const unkinked = unkinkSelfIntersectingPolygon(finalGeom);
      finalGeom = unkinked.geometry;
      applied.add(
        unkinked.splitParts > 1
          ? `Auto-unkinked self-intersecting polygon into ${unkinked.splitParts} clean parts`
          : 'Auto-unkinked self-intersecting polygon'
      );
    }

    const cleanCountry = (p.country || defaultCountry).trim().toUpperCase().slice(0, 2) || 'IN';

    return {
      ...p,
      geometry: finalGeom,
      areaHa: res.areaHa > 0 ? res.areaHa : p.areaHa,
      country: cleanCountry,
      // Keep original low-precision warning honest (we can't invent real GPS precision!)
      rawMinDecimals: p.rawMinDecimals,
      flags: {
        ...p.flags,
        swappedOnParse: false,
        utmOnParse: false,
        openRingOnParse: false,
        selfIntersectingOnParse: false,
      },
    };
  });

  const exportGeoJson = buildEudrGeoJSON(
    healedPlots.map((p) => {
      const c = computeCentroid(p.geometry);
      return {
        farmer_name: p.name,
        gps_latitude: c.lat,
        gps_longitude: c.lng,
        land_area_hectares: p.areaHa,
        geometry_geojson: p.geometry,
      };
    }),
    defaultCountry
  );

  return {
    healedPlots,
    fixesApplied:
      applied.size > 0
        ? Array.from(applied)
        : ['Normalized all features to RFC 7946 CCW, 6-decimal format & TRACES NT V4 properties.'],
    exportGeoJson,
  };
}

/** Generate WhatsApp / email friendly audit summary */
export function buildShareableSummary(report: PreCheckReport): string {
  const lines = [
    `EUDR Pre-Check Assessment (${report.commodity.toUpperCase()})`,
    ...report.independentScores.map((s) => `• ${s.label}: ${s.score}/100 (${s.status.toUpperCase()})`),
    `• Dec 2020 Forest Screening: ${report.environmentalLabel}`,
    `Plots Checked: ${report.plotCount} · Total Area: ${report.totalAreaHa.toFixed(2)} ha`,
    `Errors: ${report.errorCount} · Warnings: ${report.warningCount}`,
  ];
  if (report.hardBlockers.length > 0) {
    lines.push('', 'Hard Blockers:');
    report.hardBlockers.forEach((b) => lines.push(`⛔ ${b}`));
  }
  if (report.issues.length > 0) {
    lines.push('', 'Top Findings:');
    report.issues.slice(0, 5).forEach((i) => {
      const icon = i.severity === 'error' ? '❌' : i.severity === 'warning' ? '⚠️' : 'ℹ️';
      lines.push(`${icon} [${i.plotName}] ${i.title}`);
    });
  }
  lines.push('', 'Note: Geometry validation alone does not certify EUDR compliance.');
  lines.push('Checked free (no login) at https://eudr.naturexpress.in/check');
  return lines.join('\n');
}

/** Generate plain-language WhatsApp field re-survey instructions for FPOs & field officers */
export function buildWhatsAppResurveyMessage(plots: PreCheckPlot[], report: PreCheckReport): string {
  const lines: string[] = [
    '*EUDR Field GPS Re-Survey Request*',
    `Commodity: ${report.commodity.toUpperCase()}`,
    '',
  ];
  const broken = plots
    .map((p, idx) => ({
      plot: p,
      idx,
      issues: report.issues.filter((i) => i.plotIndex === idx && i.severity === 'error'),
    }))
    .filter((entry) => entry.issues.length > 0);

  if (broken.length === 0) {
    lines.push('All submitted plots passed basic geometry checks — no field re-survey required for geometry.');
    return lines.join('\n');
  }

  broken.forEach(({ plot, issues }) => {
    lines.push(`*Plot: ${plot.name}*`);
    issues.forEach((i) => {
      if (i.code === 'LOW_DECIMAL_PRECISION') {
        lines.push('• GPS accuracy too low (<6 decimals). Stand in the clear, wait for GPS lock, and record at least 6 decimal places. Do NOT add trailing zeros.');
      } else if (i.code === 'SELF_INTERSECTION') {
        lines.push('• Farm boundary lines cross each other ("bow-tie"). Please walk the perimeter in order around the outside edge without skipping corners.');
      } else if (i.code === 'POINT_OVER_4HA') {
        lines.push(`• Plot is ${plot.areaHa.toFixed(2)} ha (>4 ha). A single pin is NOT allowed — please walk and record the full boundary polygon.`);
      } else {
        lines.push(`• ${i.title}: ${i.message}`);
      }
    });
    lines.push('');
  });
  lines.push('Reply with updated coordinates/KML when captured.');
  lines.push('Checklist generated at https://eudr.naturexpress.in/check');
  return lines.join('\n');
}

/** Compute SHA-256 hex digest (first 16 chars) for audit-grade file/input identification */
export async function computeInputChecksum(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16)
      .toUpperCase();
  }
  return 'N/A';
}

/** Return intersection vertices in a polygon ring for inline SVG error highlighting */
export function findSelfIntersectionVertices(ring: number[][]): number[][] {
  if (!Array.isArray(ring) || ring.length < 4) return [];
  const ccw = (p1: number[], p2: number[], p3: number[]) =>
    (p3[1] - p1[1]) * (p2[0] - p1[0]) > (p2[1] - p1[1]) * (p3[0] - p1[0]);
  const hit = (a1: number[], a2: number[], b1: number[], b2: number[]) =>
    ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);

  const flagged: number[][] = [];
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (hit(ring[i], ring[i + 1], ring[j], ring[j + 1])) {
        flagged.push(ring[i], ring[i + 1], ring[j], ring[j + 1]);
      }
    }
  }
  return flagged;
}

// ── 1-Click WOW Demo Presets ─────────────────────────────────────────────────
export interface PreCheckDemoPreset {
  id: 'messy-coffee' | 'bowtie-polygon' | 'clean-estate';
  label: string;
  subtitle: string;
  mode: 'csv' | 'geojson';
  content: string;
}

export const PRECHECK_DEMO_PRESETS: PreCheckDemoPreset[] = [
  {
    id: 'messy-coffee',
    label: 'Messy Coffee CSV',
    subtitle: '3 classic errors',
    mode: 'csv',
    content: [
      'Farmer Name,Latitude,Longitude,Land Area',
      'Coorg Heritage Plot A,75.738194,12.421562,2.4 acres',
      'Chikmagalur Slope B,13.316,75.772,1.8 ha',
      'Wayanad Estate C,11.685412,76.132018,6.5 ha',
    ].join('\n'),
  },
  {
    id: 'bowtie-polygon',
    label: 'Bow-Tie Polygon',
    subtitle: 'Self-intersection',
    mode: 'geojson',
    content: JSON.stringify(
      {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              ProducerName: 'Kinked Coffee Estate (Kodagu)',
              ProducerCountry: 'IN',
              Area: 4.85,
            },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.731112, 12.421112],
                  [75.733224, 12.423224],
                  [75.733224, 12.421112],
                  [75.731112, 12.423224],
                  [75.731112, 12.421112],
                ],
              ],
            },
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'clean-estate',
    label: 'Clean Arabica Estate',
    subtitle: 'TRACES Ready',
    mode: 'geojson',
    content: JSON.stringify(
      {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {
              ProducerName: 'Baba Budangiri Arabica Block 1',
              ProducerCountry: 'IN',
              Area: 4.62,
            },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.771204, 13.316108],
                  [75.773412, 13.316108],
                  [75.773412, 13.318024],
                  [75.771204, 13.318024],
                  [75.771204, 13.316108],
                ],
              ],
            },
          },
          {
            type: 'Feature',
            properties: {
              ProducerName: 'Madikeri Smallholder Plot 2',
              ProducerCountry: 'IN',
              Area: 1.85,
            },
            geometry: {
              type: 'Point',
              coordinates: [75.738194, 12.421562],
            },
          },
        ],
      },
      null,
      2
    ),
  },
];

// Re-export helpers for UI convenience
export { parseGeoJSONText, parseKMLText, computeCentroid, requiresPolygon };
export type { EUDRGeometry, GeoJSONPolygon, GeoJSONMultiPolygon };
