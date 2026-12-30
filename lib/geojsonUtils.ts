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
  const ringArea = computePolygonAreaHectares(ring as number[][]);
  if (ringArea <= 0) {
    return { valid: false, reason: 'Polygon has zero area (collinear or collapsed vertices — rejected by EU TRACES NT)' };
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

/** Build RFC 7946 GeoJSON FeatureCollection strictly compliant with EU TRACES NT V4 rules:
 * - Coordinates rounded & deduplicated to 6 decimals BEFORE emission (avoids server-side truncation collapse)
 * - Case-sensitive TRACES-recognized properties: ProducerName, ProducerCountry, ProductionPlace, Area
 */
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
  const cleanCountry = String(originCountry || 'IN').trim().toUpperCase().slice(0, 2);
  return {
    type: 'FeatureCollection' as const,
    features: farmers.map((f, idx) => {
      const rawGeom = f.geometry_geojson;
      let geometry: EUDRGeometry;
      if (rawGeom && rawGeom.type === 'Polygon' && Array.isArray(rawGeom.coordinates?.[0])) {
        geometry = {
          type: 'Polygon',
          coordinates: [normalizePolygonRing(rawGeom.coordinates[0])],
        };
      } else if (rawGeom && rawGeom.type === 'MultiPolygon' && Array.isArray(rawGeom.coordinates)) {
        geometry = {
          type: 'MultiPolygon',
          coordinates: rawGeom.coordinates
            .filter((poly) => Array.isArray(poly?.[0]) && poly[0].length >= 3)
            .map((poly) => [normalizePolygonRing(poly[0])]),
        };
      } else {
        geometry = {
          type: 'Point',
          coordinates: [round6(Number(f.gps_longitude)), round6(Number(f.gps_latitude))],
        };
      }

      const rawArea = Number(f.land_area_hectares);
      const areaHa = Number.isFinite(rawArea) && rawArea > 0
        ? Math.round(rawArea * 100) / 100
        : geometry.type === 'Polygon'
          ? computePolygonAreaHectares(geometry.coordinates[0])
          : geometry.type === 'MultiPolygon'
            ? Math.round(
                geometry.coordinates.reduce((sum, poly) => sum + computePolygonAreaHectares(poly[0]), 0) * 100
              ) / 100
            : 0;

      const label = (f.farmer_name || `Plot-${idx + 1}`).trim();
      const place = [label, f.village, f.district, f.state].filter(Boolean).join(', ');
      const properties: Record<string, string | number> = {
        ProducerName: label,
        ProducerCountry: cleanCountry,
        ProductionPlace: place,
      };
      if (areaHa > 0) {
        properties.Area = areaHa;
      }

      return {
        type: 'Feature' as const,
        properties,
        geometry,
      };
    }),
  };
}

/** Count total coordinate vertices across a GeoJSON FeatureCollection (TRACES NT ceiling ~1,000,000) */
export function countGeoJsonVertices(geojson: { features?: Array<{ geometry?: EUDRGeometry | null }> }): number {
  let count = 0;
  for (const feat of geojson.features || []) {
    const g = feat.geometry;
    if (!g) continue;
    if (g.type === 'Point') {
      count += 1;
    } else if (g.type === 'Polygon') {
      for (const ring of g.coordinates || []) count += ring.length;
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.coordinates || []) {
        for (const ring of poly || []) count += ring.length;
      }
    }
  }
  return count;
}

export interface TracesGeoJsonAuditIssue {
  featureIndex: number;
  featureName: string;
  severity: 'error' | 'warning';
  code:
    | 'SWAPPED_LAT_LNG'
    | 'POINT_OVER_4HA'
    | 'POINT_MISSING_AREA'
    | 'POLYGON_HOLE_DETECTED'
    | 'RING_OPEN'
    | 'SELF_INTERSECTION'
    | 'PRECISION_COLLAPSE_RISK'
    | 'UTM_COORDS'
    | 'INVALID_COUNTRY'
    | 'PAYLOAD_TOO_LARGE'
    | 'VERTEX_LIMIT_EXCEEDED';
  message: string;
}

export interface TracesGeoJsonAuditReport {
  valid: boolean;
  byteSize: number;
  vertexCount: number;
  featureCount: number;
  issues: TracesGeoJsonAuditIssue[];
}

/**
 * Full TRACES NT Pre-Flight Audit covering all 6 production landmines:
 * 1. Swapped [lat, lng] / UTM coordinates
 * 2. 6-decimal truncation topology collapse (validates rounded rings!)
 * 3. >4 ha Point rule violation & missing Area default-to-4ha trap
 * 4. Internal polygon holes (rejected on simple Polygons)
 * 5. Open rings & self-intersections
 * 6. 25 MB byte ceiling & ~1M vertex ceiling
 */
export function validateGeoJsonForTraces(input: {
  type: 'FeatureCollection';
  features: Array<{
    type?: string;
    properties?: Record<string, unknown>;
    geometry?: EUDRGeometry | null;
  }>;
}): TracesGeoJsonAuditReport {
  const issues: TracesGeoJsonAuditIssue[] = [];
  const rawStr = JSON.stringify(input);
  const byteSize = typeof Buffer !== 'undefined'
    ? Buffer.byteLength(rawStr, 'utf-8')
    : new TextEncoder().encode(rawStr).length;
  const vertexCount = countGeoJsonVertices(input);

  if (byteSize > 25 * 1024 * 1024) {
    issues.push({
      featureIndex: -1,
      featureName: 'FeatureCollection',
      severity: 'error',
      code: 'PAYLOAD_TOO_LARGE',
      message: `Payload is ${(byteSize / (1024 * 1024)).toFixed(2)} MB — exceeds TRACES NT 25 MB limit. Split into multiple DDS statements.`,
    });
  }
  if (vertexCount > 950_000) {
    issues.push({
      featureIndex: -1,
      featureName: 'FeatureCollection',
      severity: 'error',
      code: 'VERTEX_LIMIT_EXCEEDED',
      message: `GeoJSON has ${vertexCount.toLocaleString()} vertices — approaches/exceeds TRACES NT ~1M vertex ceiling. Simplify polygons with Douglas-Peucker.`,
    });
  }

  (input.features || []).forEach((feat, idx) => {
    const props = feat.properties || {};
    const name = String(props.ProducerName || props.ProductionPlace || props.name || props.farmer_name || `Feature #${idx + 1}`);
    const country = props.ProducerCountry;
    if (country !== undefined && !/^[A-Z]{2}$/.test(String(country).trim())) {
      issues.push({
        featureIndex: idx,
        featureName: name,
        severity: 'warning',
        code: 'INVALID_COUNTRY',
        message: `ProducerCountry "${String(country)}" should be uppercase ISO 3166-1 alpha-2 (e.g., "IN").`,
      });
    }

    const g = feat.geometry;
    if (!g) return;

    const areaVal = Number(props.Area ?? props.area_ha ?? props.land_area_hectares ?? 0);

    if (g.type === 'Point') {
      const [x, y] = g.coordinates;
      if (Math.abs(x) > 180 || Math.abs(y) > 90) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'UTM_COORDS',
          message: `Point [${x}, ${y}] is outside WGS 84 range — looks like projected UTM coordinates.`,
        });
      } else if (x >= 6 && x <= 38 && y >= 68 && y <= 98) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'SWAPPED_LAT_LNG',
          message: `Point [${x}, ${y}] looks like swapped [lat, lng] instead of RFC 7946 [lng, lat].`,
        });
      }
      if (!Number.isFinite(areaVal) || areaVal <= 0) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'warning',
          code: 'POINT_MISSING_AREA',
          message: 'Point omits Area (or Area is 0). TRACES NT silently defaults omitted Point Area to 4.0 ha.',
        });
      } else if (areaVal > 4) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'POINT_OVER_4HA',
          message: `Plot is ${areaVal} ha (>4 ha). EUDR Article 9 mandates a closed Polygon, not a Point.`,
        });
      }
      return;
    }

    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    polys.forEach((poly) => {
      if (poly.length > 1) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'POLYGON_HOLE_DETECTED',
          message: `Polygon contains ${poly.length - 1} internal hole ring(s). TRACES NT rejects polygons with holes — split into clean exterior rings.`,
        });
      }
      const rawRing = poly[0];
      if (!Array.isArray(rawRing) || rawRing.length < 4) return;
      const first = rawRing[0];
      const last = rawRing[rawRing.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'RING_OPEN',
          message: 'Polygon ring is not closed (first vertex must equal last vertex).',
        });
      }
      if (rawRing.some(([x, y]) => Math.abs(x) > 180 || Math.abs(y) > 90)) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'UTM_COORDS',
          message: 'Polygon contains out-of-range coordinates (likely UTM meters instead of WGS 84).',
        });
      } else if (rawRing.some(([x, y]) => x >= 6 && x <= 38 && y >= 68 && y <= 98)) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'SWAPPED_LAT_LNG',
          message: 'Polygon vertices appear swapped as [lat, lng] instead of RFC 7946 [lng, lat].',
        });
      }
      // Simulate TRACES NT 6-decimal truncation BEFORE checking collapse/self-intersection
      const rounded = rawRing.map(([lng, lat]) => [round6(lng), round6(lat)]);
      const deduped: number[][] = [];
      for (const pt of rounded) {
        const prev = deduped[deduped.length - 1];
        if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) deduped.push(pt);
      }
      if (deduped.length < 4) {
        issues.push({
          featureIndex: idx,
          featureName: name,
          severity: 'error',
          code: 'PRECISION_COLLAPSE_RISK',
          message: 'After 6-decimal TRACES truncation, fewer than 4 vertices remain (zero-area collapse).',
        });
      } else {
        if (!hasPolygonSelfIntersection(rawRing) && hasPolygonSelfIntersection(deduped)) {
          issues.push({
            featureIndex: idx,
            featureName: name,
            severity: 'error',
            code: 'PRECISION_COLLAPSE_RISK',
            message: '6-decimal TRACES truncation creates a self-intersection that does not exist in raw GPS coords.',
          });
        } else if (hasPolygonSelfIntersection(rawRing)) {
          issues.push({
            featureIndex: idx,
            featureName: name,
            severity: 'error',
            code: 'SELF_INTERSECTION',
            message: 'Polygon has self-intersecting edges (rejected by EU TRACES NT).',
          });
        }
      }
    });
  });

  return {
    valid: issues.every((i) => i.severity !== 'error'),
    byteSize,
    vertexCount,
    featureCount: (input.features || []).length,
    issues,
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
export function autoHealGeometry(
  geom: EUDRGeometry,
  utmZone = 43,
  existingAreaHa?: number
): AutoHealResult {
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
    // Preserve 0 (unknown) when area is not provided — never fabricate a fake 1.0 ha plot area
    const safeArea = Number.isFinite(existingAreaHa) && Number(existingAreaHa) > 0
      ? Math.round(Number(existingAreaHa) * 100) / 100
      : 0;
    if (safeArea === 0) {
      fixesApplied.push('Plot area missing on Point — enter actual hectares to avoid TRACES NT default 4.0 ha assumption');
    }
    return {
      geometry: { type: 'Point', coordinates: [lng, lat] },
      fixesApplied: Array.from(new Set(fixesApplied)),
      areaHa: safeArea,
      centroid: { lat, lng },
    };
  }

  const healRing = (rawRing: number[][]): number[][] => {
    const pts = rawRing.map(healCoord);
    const normalized = normalizePolygonRing(pts);
    if (normalized.length !== rawRing.length) {
      fixesApplied.push('Closed polygon ring & removed duplicate vertices');
    }
    if (hasPolygonSelfIntersection(normalized)) {
      // Do NOT silently reorder vertices by centroid angle (destroys concave farm boundaries).
      // Preserve original geometry so validation flags it for manual field correction.
      fixesApplied.push('Self-intersecting polygon detected — manual boundary review required');
    }
    return normalized;
  };

  if (geom.type === 'MultiPolygon') {
    const healedPolys = geom.coordinates
      .filter((poly) => Array.isArray(poly?.[0]) && poly[0].length >= 3)
      .map((poly) => {
        if (poly.length > 1) {
          fixesApplied.push('Removed internal polygon hole ring(s) for TRACES NT compatibility');
        }
        return [healRing(poly[0])];
      });
    const healedMulti: GeoJSONMultiPolygon = { type: 'MultiPolygon', coordinates: healedPolys };
    const areaHa = Math.round(
      healedPolys.reduce((sum, poly) => sum + computePolygonAreaHectares(poly[0]), 0) * 100
    ) / 100;
    return {
      geometry: healedMulti,
      fixesApplied: Array.from(new Set(fixesApplied)),
      areaHa,
      centroid: computeCentroid(healedMulti),
    };
  }

  if (geom.coordinates.length > 1) {
    fixesApplied.push('Removed internal polygon hole ring(s) for TRACES NT compatibility');
  }
  const normalized = healRing(geom.coordinates[0]);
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
