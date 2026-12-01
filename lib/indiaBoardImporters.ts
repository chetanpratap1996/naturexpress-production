// lib/indiaBoardImporters.ts — Parsers for Coffee Board (India Coffee App) & Rubber Board (BSNR)

import {
  computeCentroid,
  computePolygonAreaHectares,
  normalizePolygonRing,
  parseGeoJSONText,
  parseKMLText,
  type EUDRGeometry,
} from './geojsonUtils';

export type IndiaBoardSource = 'coffee_board_india' | 'rubber_board_bsnr' | 'generic';

export interface ImportedBoardPlot {
  farmer_name: string;
  board_source: IndiaBoardSource;
  board_plot_id: string;
  survey_number?: string;
  village?: string;
  district?: string;
  state?: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  geometry_geojson: EUDRGeometry;
}

/**
 * Normalize CSV row objects exported from Coffee Board ("India Coffee" app) or Rubber Board (BSNR)
 */
export function normalizeBoardCSVRows(
  rows: Record<string, string | number | undefined>[],
  source: IndiaBoardSource
): ImportedBoardPlot[] {
  const out: ImportedBoardPlot[] = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const get = (...keys: string[]) => {
      for (const k of keys) {
        const found = Object.keys(r).find((rk) => rk.trim().toLowerCase() === k.toLowerCase());
        if (found && r[found] !== undefined && String(r[found]).trim() !== '') {
          return String(r[found]).trim();
        }
      }
      return '';
    };

    const name =
      get('farmer_name', 'grower_name', 'estate_name', 'producer_name', 'name') ||
      `Plot-${i + 1}`;
    const boardPlotId =
      get('bsnr_id', 'estate_id', 'grower_id', 'plot_id', 'registration_no') ||
      `${source.toUpperCase()}-${i + 1}`;
    const survey = get('survey_no', 'survey_number', 'khasra_no', 'rtc_no');
    const village = get('village', 'panchayat', 'taluk');
    const district = get('district');
    const state = get('state') || (source === 'coffee_board_india' ? 'Karnataka' : 'Kerala');

    const rawPoly = get('polygon_geojson', 'geojson', 'geometry', 'wkt_or_geojson');
    let geometry: EUDRGeometry | null = null;
    let lat = parseFloat(get('latitude', 'lat', 'gps_latitude'));
    let lng = parseFloat(get('longitude', 'lng', 'lon', 'gps_longitude'));
    let areaHa = parseFloat(get('area_ha', 'land_area_hectares', 'area_hectares', 'hectares')) || 0;

    if (rawPoly && rawPoly.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawPoly);
        if (parsed.type === 'Polygon' && Array.isArray(parsed.coordinates?.[0])) {
          const ring = normalizePolygonRing(parsed.coordinates[0]);
          geometry = { type: 'Polygon', coordinates: [ring] };
          const c = computeCentroid(geometry);
          lat = c.lat;
          lng = c.lng;
          if (!areaHa) areaHa = computePolygonAreaHectares(ring);
        }
      } catch {
        // Ignore malformed inline GeoJSON and fall back to point
      }
    }

    if (isNaN(lat) || isNaN(lng)) continue;

    if (!geometry) {
      geometry = {
        type: 'Point',
        coordinates: [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6],
      };
    }

    out.push({
      farmer_name: name,
      board_source: source,
      board_plot_id: boardPlotId,
      survey_number: survey || undefined,
      village: village || undefined,
      district: district || undefined,
      state: state || undefined,
      gps_latitude: Math.round(lat * 1e6) / 1e6,
      gps_longitude: Math.round(lng * 1e6) / 1e6,
      land_area_hectares: areaHa || 1.0,
      geometry_geojson: geometry,
    });
  }

  return out;
}

/**
 * Parse KML or GeoJSON exported from Coffee Board / Rubber Board portals
 */
export function parseBoardSpatialFile(
  content: string,
  fileName: string,
  source: IndiaBoardSource
): ImportedBoardPlot[] {
  const lower = fileName.toLowerCase();
  const features = lower.endsWith('.kml') ? parseKMLText(content) : parseGeoJSONText(content);

  return features.map((f, idx) => ({
    farmer_name: f.name,
    board_source: source,
    board_plot_id: `${source.toUpperCase()}-${idx + 1}`,
    gps_latitude: f.lat,
    gps_longitude: f.lng,
    land_area_hectares: f.areaHa,
    geometry_geojson: f.geometry,
  }));
}
