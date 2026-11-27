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

/** Ensure outer ring is closed (first === last), 6+ decimal places, and counter-clockwise (RFC 7946) */
export function normalizePolygonRing(ring: number[][]): number[][] {
  if (ring.length < 3) return ring;
  const cleaned = ring.map(([lng, lat]) => [round6(lng), round6(lat)]);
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

/** Spherical excess / geodesic approximation of polygon area in hectares */
export function computePolygonAreaHectares(ring: number[][]): number {
  if (ring.length < 3) return 0;
  const R = 6378137; // Earth radius in meters
  let area = 0;
  const rad = Math.PI / 180;
  for (let i = 0; i < ring.length; i++) {
    const [lon1, lat1] = ring[i];
    const [lon2, lat2] = ring[(i + 1) % ring.length];
    area += (lon2 - lon1) * rad * (2 + Math.sin(lat1 * rad) + Math.sin(lat2 * rad));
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

export function isPlotEudrGeometryValid(farmer: {
  gps_latitude?: number | null;
  gps_longitude?: number | null;
  land_area_hectares?: number | null;
  geometry_geojson?: EUDRGeometry | null;
}): { valid: boolean; reason?: string } {
  const lat = Number(farmer.gps_latitude);
  const lng = Number(farmer.gps_longitude);
  if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
    return { valid: false, reason: 'Missing GPS coordinates' };
  }
  const area = Number(farmer.land_area_hectares || 0);
  if (requiresPolygon(area)) {
    const g = farmer.geometry_geojson;
    if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) {
      return { valid: false, reason: `Plot is ${area} ha (>4 ha): EUDR requires a Polygon boundary` };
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
    } else if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const [lng, lat] = geom.coordinates;
      const areaHa = Number(props.area_ha || props.Area || props.land_area_hectares) || 1.0;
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
          areaHa: 1.0,
          geometry: { type: 'Point', coordinates: [round6(lng), round6(lat)] },
        });
      }
    }
  }
  return out;
}
