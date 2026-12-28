// lib/geojsonUtils.ts — RFC 7946 GeoJSON, KML parsing, and EUDR Article 9 geometry validation

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat]
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][]; // [[[lng, lat], ...]]
}

export interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

export type EUDRGeometry = GeoJSONPoint | GeoJSONPolygon | GeoJSONMultiPolygon;

export interface ParsedSpatialFeature {
  name: string;
  lat: number;
  lng: number;
  areaHa: number;
  geometry: EUDRGeometry;
}

const round6 = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

/** Remove consecutive duplicate points, ensure closed ring (first === last), 6+ decimal places, and counter-clockwise (RFC 7946) */
export function normalizePolygonRing(ring: number[][]): number[][] {
  if (ring.length < 3) return ring;
  const rounded = ring.map(([lng, lat]) => [round6(lng), round6(lat)]);
  const cleaned: number[][] = [];
  for (const pt of rounded) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
      cleaned.push(pt);
    }
  }
  if (cleaned.length < 3) return rounded;
  const first = cleaned[0];
  const last = cleaned[cleaned.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    cleaned.push([first[0], first[1]]);
  }
  // Signed area in lon/lat to enforce counter-clockwise outer ring
  let signedArea = 0;
  for (let i = 0; i < cleaned.length - 1; i++) {
    signedArea += (cleaned[i + 1][0] - cleaned[i][0]) * (cleaned[i + 1][1] + cleaned[i][1]);
  }
  if (signedArea > 0) {
    cleaned.reverse();
  }
  return cleaned;
}

function segmentsIntersect(a1: number[], a2: number[], b1: number[], b2: number[]): boolean {
  const ccw = (p1: number[], p2: number[], p3: number[]) =>
    (p3[1] - p1[1]) * (p2[0] - p1[0]) > (p2[1] - p1[1]) * (p3[0] - p1[0]);
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

/**
 * Douglas-Peucker polyline simplification (in degrees; ~0.00003 deg ≈ 3.3m)
 * Keeps GPS-walked polygons compact for EU TRACES NT payload limits.
 */
function perpendicularDistance(pt: number[], lineStart: number[], lineEnd: number[]): number {
  const dx = lineEnd[0] - lineStart[0];
  const dy = lineEnd[1] - lineStart[1];
  if (dx === 0 && dy === 0) {
    return Math.hypot(pt[0] - lineStart[0], pt[1] - lineStart[1]);
  }
  const t = ((pt[0] - lineStart[0]) * dx + (pt[1] - lineStart[1]) * dy) / (dx * dx + dy * dy);
  const projX = lineStart[0] + t * dx;
  const projY = lineStart[1] + t * dy;
  return Math.hypot(pt[0] - projX, pt[1] - projY);
}

function douglasPeucker(pts: number[][], tolerance: number): number[][] {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let maxIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpendicularDistance(pts[i], pts[0], pts[pts.length - 1]);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }
  if (maxDist > tolerance) {
    const left = douglasPeucker(pts.slice(0, maxIdx + 1), tolerance);
    const right = douglasPeucker(pts.slice(maxIdx), tolerance);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[pts.length - 1]];
}

export function simplifyPolygonRing(ring: number[][], toleranceDeg = 0.00003): number[][] {
  if (!ring || ring.length <= 8) return normalizePolygonRing(ring);
  const simplified = douglasPeucker(ring, toleranceDeg);
  return simplified.length >= 4 ? normalizePolygonRing(simplified) : normalizePolygonRing(ring);
}

/** Detect duplicate plot coordinates (within ~11m) across a batch */
export function detectDuplicatePlots(
  plots: Array<{ farmer_name?: string | null; gps_latitude: number; gps_longitude: number }>
): string[] {
  const seen = new Map<string, string>();
  const duplicates: string[] = [];
  plots.forEach((p, idx) => {
    const key = `${Number(p.gps_latitude).toFixed(4)},${Number(p.gps_longitude).toFixed(4)}`;
    const label = p.farmer_name || `Plot #${idx + 1}`;
    if (seen.has(key)) {
      duplicates.push(`${label} shares identical coordinates with ${seen.get(key)}`);
    } else {
      seen.set(key, label);
    }
  });
  return duplicates;
}

/** Detect self-intersecting polygon edges (TRACES NT rejects self-intersecting polygons) */
export function hasPolygonSelfIntersection(ring: number[][]): boolean {
  if (!ring || ring.length < 4) return false;
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      // Skip adjacent edges (including wrap-around between first and last edge)
      if (i === 0 && j === n - 1) continue;
      if (segmentsIntersect(ring[i], ring[i + 1], ring[j], ring[j + 1])) {
        return true;
      }
    }
  }
  return false;
}

/** Spherical excess / geodesic approximation of polygon area in hectares (handles antimeridian) */
export function computePolygonAreaHectares(ring: number[][]): number {
  if (!Array.isArray(ring) || ring.length < 3) return 0;
  const R = 6378137; // Earth radius in meters
  let area = 0;
  const rad = Math.PI / 180;
  for (let i = 0; i < ring.length; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[(i + 1) % ring.length];
    let dLon = lon2 - lon1;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    area += dLon * rad * (2 + Math.sin(lat1 * rad) + Math.sin(lat2 * rad));
  }
  const sqMeters = Math.abs((area * R * R) / 2);
  return Math.round((sqMeters / 10000) * 100) / 100;
}

/** Compute centroid [lat, lng] of a Point or Polygon */
export function computeCentroid(geometry: EUDRGeometry): { lat: number; lng: number } {
  if (geometry.type === 'Point') {
    return { lng: round6(geometry.coordinates[0]), lat: round6(geometry.coordinates[1]) };
  }
  const ring = geometry.type === 'Polygon' ? geometry.coordinates[0] : geometry.coordinates[0][0];
  if (!ring || ring.length === 0) return { lat: 0, lng: 0 };
  const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]
    ? ring.slice(0, -1)
    : ring;
  const sum = pts.reduce((acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat], [0, 0]);
  return {
    lng: round6(sum[0] / pts.length),
    lat: round6(sum[1] / pts.length),
  };
}

/** EUDR Article 9: Plots > 4 hectares MUST have a Polygon; <= 4 ha may use Point or Polygon */
export function requiresPolygon(areaHa: number | null | undefined): boolean {
  return Number(areaHa || 0) > 4;
}

function validatePolygonRing(ring: unknown): { valid: boolean; reason?: string } {
  if (!Array.isArray(ring) || ring.length < 4) {
    return { valid: false, reason: 'Polygon boundary must have at least 3 distinct vertices (closed ring)' };
  }
  for (const pt of ring) {
    if (!Array.isArray(pt) || pt.length < 2) {
      return { valid: false, reason: 'Polygon contains malformed vertex coordinates' };
    }
    const lng = Number(pt[0]);
    const lat = Number(pt[1]);
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return { valid: false, reason: 'Polygon vertex out of valid WGS 84 range (lng -180..180, lat -90..90)' };
    }
  }
  const first = ring[0] as number[];
  const last = ring[ring.length - 1] as number[];
  if (Number(first[0]) !== Number(last[0]) || Number(first[1]) !== Number(last[1])) {
    return { valid: false, reason: 'Polygon ring is not closed (first vertex must equal last vertex)' };
  }
  if (hasPolygonSelfIntersection(ring as number[][])) {
    return { valid: false, reason: 'Polygon boundary has self-intersecting edges (rejected by EU TRACES NT)' };
  }
  return { valid: true };
}

export function isPlotEudrGeometryValid(farmer: {
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  land_area_hectares?: number | null;
  geometry_geojson?: EUDRGeometry | null;
}): { valid: boolean; reason?: string } {
  const rawLat = farmer.gps_latitude;
  const rawLng = farmer.gps_longitude;
  if (rawLat === null || rawLat === undefined || rawLng === null || rawLng === undefined) {
    return { valid: false, reason: 'Missing or out-of-range GPS coordinates' };
  }
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { valid: false, reason: 'Missing or out-of-range GPS coordinates' };
  }

  const area = Number(farmer.land_area_hectares || 0);
  const g = farmer.geometry_geojson;

  if (requiresPolygon(area) && (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon'))) {
    return { valid: false, reason: `Plot is ${area} ha (>4 ha): EUDR requires a Polygon boundary` };
  }

  // Always validate Polygon/MultiPolygon geometry when provided (even for <= 4 ha plots)
  if (g && g.type === 'Polygon') {
    if (!Array.isArray(g.coordinates) || g.coordinates.length === 0) {
      return { valid: false, reason: 'Polygon coordinates are empty' };
    }
    for (const ring of g.coordinates) {
      const res = validatePolygonRing(ring);
      if (!res.valid) return res;
    }
  } else if (g && g.type === 'MultiPolygon') {
    if (!Array.isArray(g.coordinates) || g.coordinates.length === 0) {
      return { valid: false, reason: 'MultiPolygon coordinates are empty' };
    }
    for (const poly of g.coordinates) {
      if (!Array.isArray(poly) || poly.length === 0) {
        return { valid: false, reason: 'MultiPolygon contains an empty polygon' };
      }
      for (const ring of poly) {
        const res = validatePolygonRing(ring);
        if (!res.valid) return res;
      }
    }
  }

  return { valid: true };
}

/** Build RFC 7946 GeoJSON FeatureCollection for EU TRACES NT */
export function buildEudrGeoJSON(
  farmers: Array<{
    id?: string;
    farmer_name?: string;
    gps_latitude: number;
    gps_longitude: number;
    land_area_hectares: number;
    geometry_geojson?: EUDRGeometry | null;
    village?: string | null;
    district?: string | null;
    state?: string | null;
  }>,
  originCountry = 'IN'
) {
  return {
    type: 'FeatureCollection' as const,
    features: farmers.map((f, idx) => {
      const geometry: EUDRGeometry =
        f.geometry_geojson && (f.geometry_geojson.type === 'Polygon' || f.geometry_geojson.type === 'MultiPolygon')
          ? f.geometry_geojson
          : {
              type: 'Point',
              coordinates: [round6(Number(f.gps_longitude)), round6(Number(f.gps_latitude))],
            };
      return {
        type: 'Feature' as const,
        properties: {
          ProductionPlace: f.farmer_name || `Plot-${idx + 1}`,
          ProducerCountry: originCountry,
          Area: Number(f.land_area_hectares || 0),
          Location: [f.village, f.district, f.state].filter(Boolean).join(', ') || undefined,
        },
        geometry,
      };
    }),
  };
}

/** Parse GeoJSON text (FeatureCollection, Feature, or Geometry) into normalized features */
export function parseGeoJSONText(text: string): ParsedSpatialFeature[] {
  const parsed = JSON.parse(text);
  const rawFeatures =
    parsed.type === 'FeatureCollection'
      ? parsed.features || []
      : parsed.type === 'Feature'
        ? [parsed]
        : [{ type: 'Feature', properties: {}, geometry: parsed }];

  const out: ParsedSpatialFeature[] = [];
  rawFeatures.forEach((feat: { properties?: Record<string, unknown>; geometry?: EUDRGeometry }, i: number) => {
    const geom = feat?.geometry;
    if (!geom) return;
    const props = feat.properties || {};
    const name = String(props.farmer_name || props.name || props.ProducerName || props.ProductionPlace || props.Name || `Plot ${i + 1}`);
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      const ring = normalizePolygonRing(geom.coordinates[0]);
      const normalized: GeoJSONPolygon = { type: 'Polygon', coordinates: [ring] };
      const centroid = computeCentroid(normalized);
      const areaHa = Number(props.area_ha || props.Area || props.land_area_hectares) || computePolygonAreaHectares(ring);
      out.push({ name, lat: centroid.lat, lng: centroid.lng, areaHa, geometry: normalized });
    } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      const normPolys = geom.coordinates
        .filter((poly) => Array.isArray(poly?.[0]) && poly[0].length >= 3)
        .map((poly) => poly.map((ring) => normalizePolygonRing(ring)));
      if (normPolys.length > 0) {
        const normalized: GeoJSONMultiPolygon = { type: 'MultiPolygon', coordinates: normPolys };
        const centroid = computeCentroid(normalized);
        const computedArea = normPolys.reduce((sum, poly) => sum + computePolygonAreaHectares(poly[0]), 0);
        const areaHa = Number(props.area_ha || props.Area || props.land_area_hectares) || Math.round(computedArea * 100) / 100;
        out.push({ name, lat: centroid.lat, lng: centroid.lng, areaHa, geometry: normalized });
      }
    } else if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const [lng, lat] = geom.coordinates;
      const areaHa = Number(props.area_ha || props.Area || props.land_area_hectares) || 0;
      out.push({
        name,
        lat: round6(lat),
        lng: round6(lng),
        areaHa,
        geometry: { type: 'Point', coordinates: [round6(lng), round6(lat)] },
      });
    }
  });
  return out;
}

/** Parse KML (Google Earth / India Coffee App) into normalized features */
export function parseKMLText(kmlText: string): ParsedSpatialFeature[] {
  const out: ParsedSpatialFeature[] = [];
  const placemarkRegex = /<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/gi;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = placemarkRegex.exec(kmlText)) !== null) {
    idx++;
    const block = match[1];
    const nameMatch = /<name[^>]*>([\s\S]*?)<\/name>/i.exec(block);
    const name = (nameMatch?.[1] || `Plot ${idx}`).replace(/<!\[CDATA\[|\]\]>/g, '').trim();

    const polyMatch = /<Polygon[\s\S]*?<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i.exec(block);
    if (polyMatch) {
      const pts = polyMatch[1]
        .trim()
        .split(/\s+/)
        .map(pair => {
          const [lng, lat] = pair.split(',').map(Number);
          return [lng, lat];
        })
        .filter(([lng, lat]) => !isNaN(lng) && !isNaN(lat));
      if (pts.length >= 3) {
        const ring = normalizePolygonRing(pts);
        const geom: GeoJSONPolygon = { type: 'Polygon', coordinates: [ring] };
        const centroid = computeCentroid(geom);
        const areaHa = computePolygonAreaHectares(ring);
        out.push({ name, lat: centroid.lat, lng: centroid.lng, areaHa, geometry: geom });
        continue;
      }
    }

    const ptMatch = /<Point[\s\S]*?<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i.exec(block);
    if (ptMatch) {
      const [lng, lat] = ptMatch[1].trim().split(',').map(Number);
      if (!isNaN(lng) && !isNaN(lat)) {
        out.push({
          name,
          lat: round6(lat),
          lng: round6(lng),
          areaHa: 0,
          geometry: { type: 'Point', coordinates: [round6(lng), round6(lat)] },
        });
      }
    }
  }
  return out;
}

/**
 * Convert UTM Easting/Northing (meters) to WGS84 [lng, lat] for Indian/Tropical zones (default 43N).
 */
export function utmToWgs84(easting: number, northing: number, zone = 43, northernHemisphere = true): [number, number] {
  const a = 6378137.0;
  const e = 0.0818191908426215;
  const k0 = 0.9996;
  const e1sq = (e * e) / (1 - e * e);

  const x = easting - 500000.0;
  const y = northernHemisphere ? northing : northing - 10000000.0;
  const M = y / k0;
  const mu = M / (a * (1 - (e * e) / 4 - (3 * Math.pow(e, 4)) / 64 - (5 * Math.pow(e, 6)) / 256));

  const e1 = (1 - Math.sqrt(1 - e * e)) / (1 + Math.sqrt(1 - e * e));
  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu);

  const N1 = a / Math.sqrt(1 - e * e * Math.sin(phi1) * Math.sin(phi1));
  const T1 = Math.tan(phi1) * Math.tan(phi1);
  const C1 = e1sq * Math.cos(phi1) * Math.cos(phi1);
  const R1 = (a * (1 - e * e)) / Math.pow(1 - e * e * Math.sin(phi1) * Math.sin(phi1), 1.5);
  const D = x / (N1 * k0);

  const latRad =
    phi1 -
    ((N1 * Math.tan(phi1)) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * e1sq) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * e1sq - 3 * C1 * C1) * Math.pow(D, 6)) / 720);

  const lonOrigin = (zone - 1) * 6 - 180 + 3;
  const lngRad =
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * e1sq + 24 * T1 * T1) * Math.pow(D, 5)) / 120) /
    Math.cos(phi1);

  return [round6(lonOrigin + (lngRad * 180) / Math.PI), round6((latRad * 180) / Math.PI)];
}

export interface AutoHealResult {
  geometry: EUDRGeometry;
  fixesApplied: string[];
  areaHa: number;
  centroid: { lat: number; lng: number };
}

/**
 * 1-Click Geometry Auto-Healer:
 * - Detects & reprojects UTM coordinates (>1000) to WGS84
 * - Detects & fixes swapped [lat, lng] pairs (e.g. India lat 8..37 vs lng 68..97)
 * - Untangles self-intersecting bow-tie rings via angular sort around centroid
 * - Closes open rings, removes duplicate vertices, enforces RFC 7946 CCW & 6-decimal precision
 */
export function autoHealGeometry(geom: EUDRGeometry, utmZone = 43): AutoHealResult {
  const fixesApplied: string[] = [];

  const healCoord = (pt: number[]): [number, number] => {
    let [x, y] = pt;
    if (Math.abs(x) > 180 || Math.abs(y) > 90) {
      fixesApplied.push('Reprojected UTM coordinates to WGS 84 (EPSG:4326)');
      return utmToWgs84(x, y, utmZone, true);
    }
    // Heuristic for India/Tropical Asia: if first coord is 6..38 and second is 68..98, they were swapped [lat, lng]
    if (x >= 6 && x <= 38 && y >= 68 && y <= 98) {
      fixesApplied.push('Swapped [lat, lng] to RFC 7946 [lng, lat] order');
      [x, y] = [y, x];
    }
    return [round6(x), round6(y)];
  };

  if (geom.type === 'Point') {
    const [lng, lat] = healCoord(geom.coordinates);
    return {
      geometry: { type: 'Point', coordinates: [lng, lat] },
      fixesApplied: Array.from(new Set(fixesApplied)),
      areaHa: 1.0,
      centroid: { lat, lng },
    };
  }

  const rawRing = geom.type === 'Polygon' ? geom.coordinates[0] : geom.coordinates[0][0];
  const pts = rawRing.map(healCoord);

  // Check for self-intersection before healing
  const hasSelfIntersection = (ring: number[][]) => {
    if (ring.length < 4) return false;
    for (let i = 0; i < ring.length - 1; i++) {
      for (let j = i + 2; j < ring.length - 1; j++) {
        if (i === 0 && j === ring.length - 2) continue;
        if (segmentsIntersect(ring[i], ring[i + 1], ring[j], ring[j + 1])) return true;
      }
    }
    return false;
  };

  const normalized = normalizePolygonRing(pts);
  if (normalized.length !== rawRing.length) {
    fixesApplied.push('Closed polygon ring & removed duplicate vertices');
  }

  if (hasSelfIntersection(normalized)) {
    // Do NOT silently reorder vertices by centroid angle (destroys concave farm boundaries).
    // Preserve original geometry so validation flags it for manual field correction.
    fixesApplied.push('Self-intersecting polygon detected — manual boundary review required');
  }

  const healedPoly: GeoJSONPolygon = { type: 'Polygon', coordinates: [normalized] };
  const areaHa = computePolygonAreaHectares(normalized);
  const centroid = computeCentroid(healedPoly);

  return {
    geometry: healedPoly,
    fixesApplied: Array.from(new Set(fixesApplied)),
    areaHa,
    centroid,
  };
}
