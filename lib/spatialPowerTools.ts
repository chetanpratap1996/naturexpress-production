// lib/spatialPowerTools.ts — Tier 1 Open-Source GIS Superpowers for NatureXpress EUDR
// Powered by: shpjs (ESRI Shapefile .zip), @tmcw/togeojson (KML/GPX),
//             @turf/unkink-polygon (bow-tie auto-repair), polygon-clipping (overlap detection).

import shp from 'shpjs';
import { kml as kmlToGeoJson, gpx as gpxToGeoJson } from '@tmcw/togeojson';
import unkinkPolygon from '@turf/unkink-polygon';
import polygonClipping, { type Polygon as ClipPolygon } from 'polygon-clipping';
import {
  computePolygonAreaHectares,
  normalizePolygonRing,
  type EUDRGeometry,
  type GeoJSONPolygon,
  type GeoJSONMultiPolygon,
} from './geojsonUtils';

export interface SpatialOverlapIssue {
  indexA: number;
  nameA: string;
  indexB: number;
  nameB: string;
  overlapAreaHa: number;
  message: string;
}

/**
 * Parse a zipped ESRI Shapefile (.zip containing .shp + .dbf + .prj) into a normalized
 * array of GeoJSON Features. Works in both browser and Node.js.
 */
export async function parseShapefileZip(
  arrayBuffer: ArrayBuffer
): Promise<Array<{ name: string; areaHa: number; geometry: EUDRGeometry }>> {
  const result = await shp(arrayBuffer);
  const collections = Array.isArray(result) ? result : [result];
  const out: Array<{ name: string; areaHa: number; geometry: EUDRGeometry }> = [];

  collections.forEach((fc) => {
    (fc?.features || []).forEach((feat: { properties?: Record<string, unknown> | null; geometry?: unknown }, idx: number) => {
      const geom = feat?.geometry as EUDRGeometry | null | undefined;
      if (!geom) return;
      const props = (feat.properties || {}) as Record<string, unknown>;
      const name = String(
        props.ProducerName || props.ProductionPlace || props.farmer_name || props.name || props.NAME || `Shapefile-Plot-${idx + 1}`
      );
      if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
        const ring = normalizePolygonRing(geom.coordinates[0]);
        out.push({
          name,
          areaHa: Number(props.Area || props.area_ha || 0) || computePolygonAreaHectares(ring),
          geometry: { type: 'Polygon', coordinates: [ring] },
        });
      } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
        const norm = geom.coordinates
          .filter((poly) => Array.isArray(poly?.[0]) && poly[0].length >= 3)
          .map((poly) => [normalizePolygonRing(poly[0])]);
        if (norm.length > 0) {
          const areaHa =
            Number(props.Area || props.area_ha || 0) ||
            Math.round(norm.reduce((s, p) => s + computePolygonAreaHectares(p[0]), 0) * 100) / 100;
          out.push({ name, areaHa, geometry: { type: 'MultiPolygon', coordinates: norm } });
        }
      } else if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
        out.push({
          name,
          areaHa: Number(props.Area || props.area_ha || 0) || 0,
          geometry: { type: 'Point', coordinates: [geom.coordinates[0], geom.coordinates[1]] },
        });
      }
    });
  });

  return out;
}

/**
 * Parse KML or GPX XML document using @tmcw/togeojson (browser DOMParser or provided XML Document).
 */
export function parseKmlOrGpxXml(
  xmlDoc: Document,
  format: 'kml' | 'gpx'
): Array<{ name: string; areaHa: number; geometry: EUDRGeometry }> {
  const fc = format === 'gpx' ? gpxToGeoJson(xmlDoc) : kmlToGeoJson(xmlDoc);
  const out: Array<{ name: string; areaHa: number; geometry: EUDRGeometry }> = [];

  (fc.features || []).forEach((feat, idx) => {
    const geom = feat?.geometry;
    if (!geom) return;
    const props = (feat.properties || {}) as Record<string, unknown>;
    const name = String(props.name || props.ProducerName || `${format.toUpperCase()}-Plot-${idx + 1}`);
    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      const ring = normalizePolygonRing(geom.coordinates[0] as number[][]);
      out.push({
        name,
        areaHa: computePolygonAreaHectares(ring),
        geometry: { type: 'Polygon', coordinates: [ring] },
      });
    } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      const norm = (geom.coordinates as number[][][][])
        .filter((poly) => Array.isArray(poly?.[0]) && poly[0].length >= 3)
        .map((poly) => [normalizePolygonRing(poly[0])]);
      if (norm.length > 0) {
        out.push({
          name,
          areaHa: Math.round(norm.reduce((s, p) => s + computePolygonAreaHectares(p[0]), 0) * 100) / 100,
          geometry: { type: 'MultiPolygon', coordinates: norm },
        });
      }
    } else if (geom.type === 'Point' && Array.isArray(geom.coordinates)) {
      const [lng, lat] = geom.coordinates as number[];
      out.push({
        name,
        areaHa: 0,
        geometry: { type: 'Point', coordinates: [lng, lat] },
      });
    }
  });

  return out;
}

/**
 * Auto-repair bow-tie / self-intersecting Polygons using @turf/unkink-polygon.
 * Returns either a clean Polygon (if 1 part) or a clean MultiPolygon (if split into 2+ parts).
 */
export function unkinkSelfIntersectingPolygon(
  poly: GeoJSONPolygon
): { geometry: GeoJSONPolygon | GeoJSONMultiPolygon; splitParts: number } {
  const ring = normalizePolygonRing(poly.coordinates[0]);
  const cleanPoly: GeoJSONPolygon = { type: 'Polygon', coordinates: [ring] };
  try {
    const res = unkinkPolygon({
      type: 'Feature',
      properties: {},
      geometry: cleanPoly,
    });
    const parts = (res.features || [])
      .map((f) => f.geometry?.coordinates?.[0])
      .filter((r): r is number[][] => Array.isArray(r) && r.length >= 4)
      .map((r) => normalizePolygonRing(r));

    if (parts.length <= 1) {
      return {
        geometry: { type: 'Polygon', coordinates: [parts[0] || ring] },
        splitParts: parts.length || 1,
      };
    }
    return {
      geometry: { type: 'MultiPolygon', coordinates: parts.map((p) => [p]) },
      splitParts: parts.length,
    };
  } catch {
    return { geometry: cleanPoly, splitParts: 1 };
  }
}

function toClipPolygon(geom: EUDRGeometry): ClipPolygon | null {
  if (geom.type === 'Polygon' && geom.coordinates?.[0]?.length >= 4) {
    return [geom.coordinates[0].map(([x, y]) => [x, y] as [number, number])];
  }
  return null;
}

/**
 * Mathematically detect overlapping neighboring farm polygons using polygon-clipping.
 * Returns pairwise overlap records where intersection area > minAreaHa (default 0.01 ha = 100 m²).
 */
export function detectOverlappingPolygons(
  features: Array<{ name: string; geometry: EUDRGeometry }>,
  minAreaHa = 0.01
): SpatialOverlapIssue[] {
  const issues: SpatialOverlapIssue[] = [];
  const polys = features.map((f, i) => ({
    index: i,
    name: f.name,
    clip: toClipPolygon(f.geometry),
  }));

  for (let i = 0; i < polys.length; i++) {
    const a = polys[i];
    if (!a.clip) continue;
    for (let j = i + 1; j < polys.length; j++) {
      const b = polys[j];
      if (!b.clip) continue;
      try {
        const inter = polygonClipping.intersection(a.clip, b.clip);
        if (!inter || inter.length === 0) continue;
        const overlapAreaHa = Math.round(
          inter.reduce((sum, poly) => sum + computePolygonAreaHectares(poly[0] || []), 0) * 100
        ) / 100;
        if (overlapAreaHa >= minAreaHa) {
          issues.push({
            indexA: a.index,
            nameA: a.name,
            indexB: b.index,
            nameB: b.name,
            overlapAreaHa,
            message: `"${a.name}" overlaps "${b.name}" by ~${overlapAreaHa.toFixed(2)} ha.`,
          });
        }
      } catch {
        // skip degenerate ring pairs
      }
    }
  }

  return issues;
}
