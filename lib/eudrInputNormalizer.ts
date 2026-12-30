/**
 * lib/eudrInputNormalizer.ts
 * Pure, deterministic auto-healing helpers for real-world Indian agricultural
 * Excel/CSV/field inputs (swapped lat/lng, DMS strings, Indian land units, commas).
 */

export interface NormalizedArea {
  hectares: number | null;
  unitDetected: string;
  autoConverted: boolean;
}

export interface NormalizedCoords {
  latitude: number | null;
  longitude: number | null;
  swapped: boolean;
  parsedFromDms: boolean;
  error?: string;
}

const UNIT_TO_HA: Array<{ match: RegExp; unit: string; factor: number }> = [
  { match: /\b(sq\.?\s*ft|sqft|square\s*feet)\b/i, unit: 'sq ft', factor: 0.0000092903 },
  { match: /\b(sq\.?\s*m|sqm|m2|m²|square\s*met(?:er|re)s?)\b/i, unit: 'sq m', factor: 0.0001 },
  { match: /\b(acre|acres|ac)\b/i, unit: 'acres', factor: 0.40468564 },
  { match: /\b(cent|cents)\b/i, unit: 'cents', factor: 0.0040468564 },
  { match: /\b(guntha|gunta|gunthas|guntas)\b/i, unit: 'gunthas', factor: 0.01011714 },
  { match: /\b(ha|hectare|hectares|hec)\b/i, unit: 'hectares', factor: 1 },
];

/**
 * Parses messy area strings like "2.4 ha", "5 acres", "1,200 cents", or bare numbers
 * with an optional column header hint (e.g. "Land Area (Acres)").
 */
export function parseAreaToHectares(raw: string | number | null | undefined, headerHint = ''): NormalizedArea {
  const text = String(raw ?? '').trim();
  if (!text) return { hectares: null, unitDetected: 'none', autoConverted: false };

  const cleaned = text.replace(/,/g, '');
  const numMatch = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!numMatch) return { hectares: null, unitDetected: 'invalid', autoConverted: false };

  const num = Number(numMatch[0]);
  if (!Number.isFinite(num) || num <= 0) {
    return { hectares: null, unitDetected: 'invalid', autoConverted: false };
  }

  // Prefer unit embedded in the cell text, otherwise fall back to column header hint
  for (const u of UNIT_TO_HA) {
    if (u.match.test(text) || u.match.test(headerHint)) {
      const ha = Number((num * u.factor).toFixed(4));
      return {
        hectares: ha,
        unitDetected: u.unit,
        autoConverted: u.factor !== 1,
      };
    }
  }

  return { hectares: Number(num.toFixed(4)), unitDetected: 'hectares', autoConverted: false };
}

/**
 * Parses a single coordinate from decimal ("13.3161 N", "75.7720°") or DMS ("13°18'57.6\"N").
 */
export function parseCoordinateValue(raw: string | number | null | undefined): { value: number | null; fromDms: boolean } {
  const text = String(raw ?? '').trim();
  if (!text) return { value: null, fromDms: false };

  // DMS format: 13°18'57.6"N or 13 18 57.6 N
  const dms = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*[°d\s]\s*(\d+(?:\.\d+)?)\s*['′m\s]\s*(\d+(?:\.\d+)?)?\s*["″s\s]*([NSEW])?\s*$/i);
  if (dms && (text.includes('°') || text.includes("'") || text.includes('′') || text.includes('"'))) {
    const deg = Math.abs(Number(dms[1]));
    const min = Number(dms[2] || 0);
    const sec = Number(dms[3] || 0);
    const hemi = (dms[4] || '').toUpperCase();
    let dec = deg + min / 60 + sec / 3600;
    if (hemi === 'S' || hemi === 'W' || Number(dms[1]) < 0) dec = -dec;
    if (!Number.isFinite(dec)) return { value: null, fromDms: true };
    return { value: Number(dec.toFixed(6)), fromDms: true };
  }

  // Decimal format with optional degree symbol / hemisphere suffix
  const hemiMatch = text.match(/([NSEW])\s*$/i);
  const numText = text.replace(/[°,\s]/g, '').replace(/[NSEW]$/i, '');
  const num = Number(numText);
  if (!Number.isFinite(num)) return { value: null, fromDms: false };

  let value = num;
  if (hemiMatch) {
    const h = hemiMatch[1].toUpperCase();
    if (h === 'S' || h === 'W') value = -Math.abs(value);
    else value = Math.abs(value);
  }
  return { value: Number(value.toFixed(6)), fromDms: false };
}

/**
 * Validates and auto-heals a coordinate pair.
 * Detects Indian swapped latitude/longitude (e.g. lat=75.77, lng=13.31) and corrects automatically.
 */
export function normalizeCoordinatePair(
  rawLat: string | number | null | undefined,
  rawLng: string | number | null | undefined
): NormalizedCoords {
  const latP = parseCoordinateValue(rawLat);
  const lngP = parseCoordinateValue(rawLng);
  const parsedFromDms = latP.fromDms || lngP.fromDms;

  if (latP.value === null && lngP.value === null) {
    return { latitude: null, longitude: null, swapped: false, parsedFromDms, error: 'Latitude and longitude required' };
  }
  if (latP.value === null) {
    return { latitude: null, longitude: lngP.value, swapped: false, parsedFromDms, error: 'Invalid latitude' };
  }
  if (lngP.value === null) {
    return { latitude: latP.value, longitude: null, swapped: false, parsedFromDms, error: 'Invalid longitude' };
  }

  let lat = latP.value;
  let lng = lngP.value;
  let swapped = false;

  // India bounds check: Lat ~6..37.5, Lng ~68..97.5 — detect classic swapped columns
  const looksSwappedForIndia =
    lat >= 68 && lat <= 97.5 && lng >= 6 && lng <= 37.5;

  if (looksSwappedForIndia) {
    const tmp = lat;
    lat = lng;
    lng = tmp;
    swapped = true;
  }

  if (lat < -90 || lat > 90) {
    return { latitude: null, longitude: lng, swapped, parsedFromDms, error: 'Invalid latitude' };
  }
  if (lng < -180 || lng > 180) {
    return { latitude: lat, longitude: null, swapped, parsedFromDms, error: 'Invalid longitude' };
  }
  if (lat === 0 && lng === 0) {
    return { latitude: null, longitude: null, swapped, parsedFromDms, error: 'Coordinates cannot be (0, 0)' };
  }

  return { latitude: lat, longitude: lng, swapped, parsedFromDms };
}

/**
 * #14 Automation: Soft bounding-box check for key Indian EUDR producing states.
 * Warns about likely typos (e.g. wrong district/state coordinates) without blocking valid edge plots.
 */
const INDIA_STATE_BOUNDS: Record<string, [number, number, number, number]> = {
  karnataka: [11.5, 18.6, 74.0, 78.7],
  kerala: [8.1, 12.9, 74.8, 77.6],
  'tamil nadu': [8.0, 13.6, 76.2, 80.4],
  'andhra pradesh': [12.6, 19.2, 76.7, 84.8],
  telangana: [15.8, 19.9, 77.2, 81.4],
  maharashtra: [15.6, 22.1, 72.6, 80.9],
  assam: [24.1, 28.0, 89.7, 96.1],
  'west bengal': [21.5, 27.3, 85.8, 89.9],
  odisha: [17.8, 22.6, 81.3, 87.5],
  'madhya pradesh': [21.1, 26.9, 74.0, 82.9],
};

export function checkIndiaStateBounds(
  lat: number | null,
  lng: number | null,
  stateName: string | null | undefined
): string | null {
  if (lat === null || lng === null || !stateName) return null;
  const key = stateName.trim().toLowerCase();
  const bounds = INDIA_STATE_BOUNDS[key];
  if (!bounds) return null;
  const [minLat, maxLat, minLng, maxLng] = bounds;
  if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) {
    return `Coordinates (${lat.toFixed(3)}, ${lng.toFixed(3)}) fall outside typical ${stateName.trim()} bounds — please verify.`;
  }
  return null;
}
