// lib/agstackGeoId.ts — Deterministic Open Farm-Plot Identifier (AgStack GeoID-compatible)
// Canonicalizes geometry coordinates (6-decimal WGS 84, sorted ring rotation) so the exact
// same farm plot produces the exact same GeoID regardless of upload order or format.

import { createHash } from 'crypto';
import type { EUDRGeometry } from './geojsonUtils';

const round6 = (n: number) => Math.round(n * 1_000_000) / 1_000_000;

function canonicalizeRing(ring: number[][]): number[][] {
  const cleaned = ring
    .map(([lng, lat]) => [round6(lng), round6(lat)])
    .filter((pt, idx, arr) => idx === 0 || pt[0] !== arr[idx - 1][0] || pt[1] !== arr[idx - 1][1]);
  if (
    cleaned.length > 1 &&
    cleaned[0][0] === cleaned[cleaned.length - 1][0] &&
    cleaned[0][1] === cleaned[cleaned.length - 1][1]
  ) {
    cleaned.pop();
  }
  if (cleaned.length === 0) return cleaned;
  // Normalize winding order to CCW (same convention as RFC 7946) so CW and CCW uploads share identical GeoID
  if (cleaned.length >= 3) {
    let signedArea = 0;
    for (let i = 0; i < cleaned.length; i++) {
      const curr = cleaned[i];
      const next = cleaned[(i + 1) % cleaned.length];
      signedArea += (next[0] - curr[0]) * (next[1] + curr[1]);
    }
    if (signedArea > 0) {
      cleaned.reverse();
    }
  }
  // Rotate ring to start from lexicographically smallest [lng, lat] vertex
  let minIdx = 0;
  for (let i = 1; i < cleaned.length; i++) {
    if (
      cleaned[i][0] < cleaned[minIdx][0] ||
      (cleaned[i][0] === cleaned[minIdx][0] && cleaned[i][1] < cleaned[minIdx][1])
    ) {
      minIdx = i;
    }
  }
  return [...cleaned.slice(minIdx), ...cleaned.slice(0, minIdx)];
}

export function canonicalizeGeometryForId(geometry: EUDRGeometry): string {
  if (geometry.type === 'Point') {
    const [lng, lat] = geometry.coordinates;
    return `POINT(${round6(lng).toFixed(6)},${round6(lat).toFixed(6)})`;
  }
  if (geometry.type === 'Polygon') {
    const ring = canonicalizeRing(geometry.coordinates[0] || []);
    return `POLYGON((${ring.map(([lng, lat]) => `${lng.toFixed(6)} ${lat.toFixed(6)}`).join(',')}))`;
  }
  const polys = geometry.coordinates
    .map((poly) => canonicalizeRing(poly[0] || []))
    .map((ring) => `((${ring.map(([lng, lat]) => `${lng.toFixed(6)} ${lat.toFixed(6)}`).join(',')}))`)
    .sort();
  return `MULTIPOLYGON(${polys.join(',')})`;
}

/**
 * Generates a deterministic `agstack:geoid` style hash (SHA-256 hex truncated to 32 chars
 * with `nxgeo_` prefix or raw hex for registry interoperability).
 */
export function computePlotGeoId(geometry: EUDRGeometry, format: 'prefixed' | 'hex' = 'prefixed'): string {
  const wkt = canonicalizeGeometryForId(geometry);
  const digest = createHash('sha256').update(wkt, 'utf-8').digest('hex').slice(0, 32);
  return format === 'hex' ? digest : `nxgeo_${digest}`;
}

/** Deduplicate an array of plots by canonical GeoID, returning unique plots and collision pairs */
export function deduplicatePlotsByGeoId<T extends { id?: string; farmer_name?: string; geometry: EUDRGeometry }>(
  plots: T[]
): {
  unique: Array<T & { geoId: string }>;
  duplicates: Array<{ geoId: string; primaryName: string; duplicateName: string }>;
} {
  const seen = new Map<string, string>();
  const unique: Array<T & { geoId: string }> = [];
  const duplicates: Array<{ geoId: string; primaryName: string; duplicateName: string }> = [];

  plots.forEach((plot, idx) => {
    const geoId = computePlotGeoId(plot.geometry);
    const label = plot.farmer_name || plot.id || `Plot-${idx + 1}`;
    if (seen.has(geoId)) {
      duplicates.push({
        geoId,
        primaryName: seen.get(geoId)!,
        duplicateName: label,
      });
    } else {
      seen.set(geoId, label);
      unique.push({ ...plot, geoId });
    }
  });

  return { unique, duplicates };
}
