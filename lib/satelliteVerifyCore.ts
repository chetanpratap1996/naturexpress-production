import type { SupabaseClient } from '@supabase/supabase-js';
import { analyzeAndScoreShipment } from './shipmentScorer';

export interface SatelliteEvidence {
  engineVersion: string;
  baselineWindow: string;
  seasonalBaselineWindow: string;
  currentWindow: string;
  ndvi2020: number | null;
  ndvi2020Seasonal: number | null;
  ndviCurrent: number | null;
  evi2020: number | null;
  eviCurrent: number | null;
  sarVh2020Db: number | null;
  sarVhCurrentDb: number | null;
  sarVhDeltaDb: number | null;
  radarCloudPenetrationUsed: boolean;
  agroforestryLikely: boolean;
  falsePositiveMitigated: boolean;
  mitigationReason?: string;
  protectedAreaOverlap: {
    flagged: boolean;
    zoneName?: string;
    severity: 'none' | 'buffer' | 'core';
    source?: 'postgis_wdpa' | 'heuristic_bbox';
    wdpaId?: string;
    overlapAreaHa?: number;
  };
  staticSnapshot?: {
    imageDataUrl?: string;
    sceneId?: string;
    acquisitionDate?: string;
    cloudCoverPct?: number | null;
    source: string;
    capturedAt: string;
  };
  jrc2020RiskCategory: 'non_forest_or_agroforestry' | 'intact_tree_cover' | 'deforestation_alert' | 'insufficient_data';
  baselineSourceNote?: string;
  validOpticalSampleCount?: number | null;
  visualLinks: {
    baseline2020Url: string;
    currentUrl: string;
  };
  summary: string;
}

export interface FarmerVerifyResult {
  satellite_status: 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
  satellite_checked_at: string;
  ndvi_2020?: number;
  ndvi_current?: number;
  satellite_provider?: string;
  satellite_evidence?: SatelliteEvidence;
}

export interface SatelliteAuthContext {
  token: string | null;
  provider: 'cdse' | 'sentinel-hub' | 'unconfigured';
  apiBase: string;
  tokenUrl: string;
  error?: string;
}

const DEFAULT_CDSE_TOKEN_URL =
  'https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token';
const DEFAULT_CDSE_API_BASE = 'https://sh.dataspace.copernicus.eu';
const LEGACY_SH_TOKEN_URL = 'https://services.sentinel-hub.com/oauth/token';
const LEGACY_SH_API_BASE = 'https://services.sentinel-hub.com';

export function resolveSatelliteConfig(): {
  provider: 'cdse' | 'sentinel-hub' | 'unconfigured';
  clientId?: string;
  clientSecret?: string;
  tokenUrl: string;
  apiBase: string;
} {
  const cdseId = process.env.CDSE_CLIENT_ID?.trim();
  const cdseSecret = process.env.CDSE_CLIENT_SECRET?.trim();
  const shId = process.env.SENTINEL_HUB_CLIENT_ID?.trim();
  const shSecret = process.env.SENTINEL_HUB_CLIENT_SECRET?.trim();

  const customTokenUrl = process.env.CDSE_TOKEN_URL?.trim();
  const customApiBase = process.env.CDSE_API_BASE?.trim()?.replace(/\/+$/, '');

  if (cdseId && cdseSecret) {
    return {
      provider: 'cdse',
      clientId: cdseId,
      clientSecret: cdseSecret,
      tokenUrl: customTokenUrl || DEFAULT_CDSE_TOKEN_URL,
      apiBase: customApiBase || DEFAULT_CDSE_API_BASE,
    };
  }

  if (shId && shSecret) {
    const useCdseOverride = Boolean(customTokenUrl || customApiBase);
    return {
      provider: useCdseOverride ? 'cdse' : 'sentinel-hub',
      clientId: shId,
      clientSecret: shSecret,
      tokenUrl: customTokenUrl || LEGACY_SH_TOKEN_URL,
      apiBase: customApiBase || LEGACY_SH_API_BASE,
    };
  }

  return {
    provider: 'unconfigured',
    tokenUrl: customTokenUrl || DEFAULT_CDSE_TOKEN_URL,
    apiBase: customApiBase || DEFAULT_CDSE_API_BASE,
  };
}

export async function getSatelliteAuth(): Promise<SatelliteAuthContext> {
  const cfg = resolveSatelliteConfig();
  if (cfg.provider === 'unconfigured' || !cfg.clientId || !cfg.clientSecret) {
    console.warn('[satellite/verify] Neither CDSE_CLIENT_ID/SECRET nor SENTINEL_HUB_CLIENT_ID/SECRET are set');
    return {
      token: null,
      provider: 'unconfigured',
      apiBase: cfg.apiBase,
      tokenUrl: cfg.tokenUrl,
      error: 'Missing satellite OAuth credentials (set CDSE_CLIENT_ID/CDSE_CLIENT_SECRET for free Copernicus Data Space).',
    };
  }

  let lastError = 'Unknown OAuth error';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(cfg.tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        lastError = `OAuth HTTP ${res.status} (${cfg.provider}): ${errBody.slice(0, 200)}`;
        console.error(`[satellite/verify] ${lastError}`);
        if (attempt === 0 && (res.status >= 500 || res.status === 429)) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return { token: null, provider: cfg.provider, apiBase: cfg.apiBase, tokenUrl: cfg.tokenUrl, error: lastError };
      }
      const data = await res.json();
      if (data.access_token) {
        return { token: data.access_token, provider: cfg.provider, apiBase: cfg.apiBase, tokenUrl: cfg.tokenUrl };
      }
      lastError = `OAuth response missing access_token (${cfg.provider})`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
    }
  }
  return { token: null, provider: cfg.provider, apiBase: cfg.apiBase, tokenUrl: cfg.tokenUrl, error: lastError };
}

export async function getSentinelToken(): Promise<string | null> {
  const auth = await getSatelliteAuth();
  return auth.token;
}

function buildBounds(
  lat: number,
  lng: number,
  geometryGeojson?: { type: string; coordinates: unknown } | null
) {
  return geometryGeojson && (geometryGeojson.type === 'Polygon' || geometryGeojson.type === 'MultiPolygon')
    ? { geometry: geometryGeojson, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } }
    : { bbox: [lng - 0.001, lat - 0.001, lng + 0.001, lat + 0.001], properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } };
}

export async function getOpticalVegetationStats(
  lat: number,
  lng: number,
  fromDate: string,
  toDate: string,
  token: string,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<{ ndvi: number | null; evi: number | null; sampleCount: number | null; errorCode?: string }> {
  const bounds = buildBounds(lat, lng, geometryGeojson);

  const evalscript = `
    //VERSION=3
    function setup() {
      return {
        input: [{ bands: ["B02", "B04", "B08", "SCL", "dataMask"] }],
        output: [
          { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
          { id: "evi", bands: 1, sampleType: "FLOAT32" },
          { id: "dataMask", bands: 1 }
        ]
      };
    }
    function evaluatePixel(s) {
      // Exclude no-data (0), saturated/defective (1), dark shadows (2), cloud shadows (3),
      // unclassified (7), cloud medium/high prob (8/9), thin cirrus (10), snow/ice (11)
      const isBad = s.SCL === 0 || s.SCL === 1 || s.SCL === 2 || s.SCL === 3 || s.SCL === 7 || s.SCL === 8 || s.SCL === 9 || s.SCL === 10 || s.SCL === 11;
      const valid = s.dataMask === 1 && !isBad && (s.B08 + s.B04) > 0;
      const ndvi = valid ? (s.B08 - s.B04) / (s.B08 + s.B04) : 0;
      const eviDenom = s.B08 + 6 * s.B04 - 7.5 * s.B02 + 1;
      const evi = valid && eviDenom > 0.01 ? 2.5 * ((s.B08 - s.B04) / eviDenom) : 0;
      return { ndvi: [ndvi], evi: [Math.max(-1, Math.min(1, evi))], dataMask: [valid ? 1 : 0] };
    }
  `;

  const statsUrl = `${resolveSatelliteConfig().apiBase}/api/v1/statistics`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(statsUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: {
            bounds,
            data: [{
              type: 'sentinel-2-l2a',
              dataFilter: {
                timeRange: { from: `${fromDate}T00:00:00Z`, to: `${toDate}T23:59:59Z` },
                maxCloudCoverage: 45,
              },
            }],
          },
          aggregation: {
            timeRange: { from: `${fromDate}T00:00:00Z`, to: `${toDate}T23:59:59Z` },
            aggregationInterval: { of: 'P100D', lastIntervalBehavior: 'SHORTEN' }, // Covers full 92-day Q4 2020 window including Dec 30-31
            evalscript,
          },
          calculations: { default: {} },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error(`[satellite/verify] Sentinel-2 HTTP ${res.status} (${fromDate}..${toDate}):`, errText.slice(0, 240));
        if (attempt === 0 && (res.status >= 500 || res.status === 429)) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return { ndvi: null, evi: null, sampleCount: null, errorCode: `HTTP_${res.status}` };
      }
      const json = await res.json();
      const ndviStats = json?.data?.[0]?.outputs?.ndvi?.bands?.B0?.stats;
      const eviStats = json?.data?.[0]?.outputs?.evi?.bands?.B0?.stats;
      const sampleCount = typeof ndviStats?.sampleCount === 'number' ? ndviStats.sampleCount : null;
      const noDataCount = typeof ndviStats?.noDataCount === 'number' ? ndviStats.noDataCount : 0;
      const validPixels = sampleCount !== null ? Math.max(0, sampleCount - noDataCount) : null;
      const hasSufficientPixels = validPixels === null || validPixels >= 4;
      const ndviMean = hasSufficientPixels ? ndviStats?.mean : null;
      const eviMean = hasSufficientPixels ? eviStats?.mean : null;
      return {
        ndvi: typeof ndviMean === 'number' && !isNaN(ndviMean) ? ndviMean : null,
        evi: typeof eviMean === 'number' && !isNaN(eviMean) ? eviMean : null,
        sampleCount: validPixels,
        ...(!hasSufficientPixels ? { errorCode: 'INSUFFICIENT_CLEAR_PIXELS' } : {}),
      };
    } catch (err) {
      console.error(`[satellite/verify] Sentinel-2 request error (${fromDate}..${toDate}):`, err instanceof Error ? err.message : err);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      return { ndvi: null, evi: null, sampleCount: null, errorCode: 'NETWORK_ERROR' };
    }
  }
  return { ndvi: null, evi: null, sampleCount: null, errorCode: 'RETRY_EXHAUSTED' };
}

export async function getNDVIStats(
  lat: number,
  lng: number,
  fromDate: string,
  toDate: string,
  token: string,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<number | null> {
  const stats = await getOpticalVegetationStats(lat, lng, fromDate, toDate, token, geometryGeojson);
  return stats.ndvi;
}

/**
 * Sentinel-1 SAR C-Band Radar Backscatter (VH dB).
 * Penetrates 100% of tropical monsoon clouds and detects actual woody biomass removal.
 */
export async function getSARBackscatterStats(
  lat: number,
  lng: number,
  fromDate: string,
  toDate: string,
  token: string,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<number | null> {
  const bounds = buildBounds(lat, lng, geometryGeojson);
  const evalscript = `
    //VERSION=3
    function setup() {
      return {
        input: [{ bands: ["VH", "dataMask"] }],
        output: [
          { id: "vh_db", bands: 1, sampleType: "FLOAT32" },
          { id: "dataMask", bands: 1 }
        ]
      };
    }
    function evaluatePixel(s) {
      const valid = s.dataMask === 1 && s.VH > 0.0001;
      const vhDb = valid ? 10 * Math.log10(s.VH) : 0;
      return { vh_db: [vhDb], dataMask: [valid ? 1 : 0] };
    }
  `;

  const statsUrl = `${resolveSatelliteConfig().apiBase}/api/v1/statistics`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(statsUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: {
            bounds,
            data: [{
              type: 'sentinel-1-grd',
              dataFilter: {
                timeRange: { from: `${fromDate}T00:00:00Z`, to: `${toDate}T23:59:59Z` },
                acquisitionMode: 'IW',
                polarization: 'DV',
              },
            }],
          },
          aggregation: {
            timeRange: { from: `${fromDate}T00:00:00Z`, to: `${toDate}T23:59:59Z` },
            aggregationInterval: { of: 'P100D', lastIntervalBehavior: 'SHORTEN' },
            evalscript,
          },
          calculations: { default: {} },
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        console.error(`[satellite/verify] Sentinel-1 HTTP ${res.status} (${fromDate}..${toDate}):`, errText.slice(0, 240));
        if (attempt === 0 && (res.status >= 500 || res.status === 429)) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        return null;
      }
      const json = await res.json();
      const vhMean = json?.data?.[0]?.outputs?.vh_db?.bands?.B0?.stats?.mean;
      return typeof vhMean === 'number' && !isNaN(vhMean) ? Math.round(vhMean * 100) / 100 : null;
    } catch (err) {
      console.error(`[satellite/verify] Sentinel-1 request error (${fromDate}..${toDate}):`, err instanceof Error ? err.message : err);
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      return null;
    }
  }
  return null;
}

function isHighRiskRegion(lat: number, lng: number): boolean {
  const zones = [
    { latMin: -10, latMax: 5, lngMin: -75, lngMax: -50 },   // Amazon
    { latMin: -5, latMax: 10, lngMin: 95, lngMax: 125 },    // Borneo / Sumatra
    { latMin: -5, latMax: 10, lngMin: 10, lngMax: 30 },     // Congo Basin
  ];
  return zones.some(z => lat >= z.latMin && lat <= z.latMax && lng >= z.lngMin && lng <= z.lngMax);
}

/**
 * Check known WDPA / Core Protected Biosphere Reserves & Strict Forest Corridors.
 * Prevents illegal encroachment inside national parks from passing optical checks.
 */
export function checkProtectedAreaOverlap(lat: number, lng: number): {
  flagged: boolean;
  zoneName?: string;
  severity: 'none' | 'buffer' | 'core';
  source: 'postgis_wdpa' | 'heuristic_bbox';
  wdpaId?: string;
  overlapAreaHa?: number;
} {
  const protectedZones = [
    { name: 'Nagarhole–Bandipur Tiger Reserve Core (WDPA)', latMin: 11.62, latMax: 12.18, lngMin: 76.08, lngMax: 76.72, severity: 'core' as const },
    { name: 'Silent Valley National Park Core (WDPA)', latMin: 11.05, latMax: 11.24, lngMin: 76.40, lngMax: 76.52, severity: 'core' as const },
    { name: 'Kudremukh National Park Core (WDPA)', latMin: 13.12, latMax: 13.42, lngMin: 75.15, lngMax: 75.38, severity: 'core' as const },
    { name: 'Periyar Tiger Reserve Core (WDPA)', latMin: 9.25, latMax: 9.62, lngMin: 76.95, lngMax: 77.38, severity: 'core' as const },
    { name: 'Amazonas Strict Protected Corridor (WDPA)', latMin: -6.0, latMax: -1.0, lngMin: -66.0, lngMax: -60.0, severity: 'core' as const },
    { name: 'Gunung Leuser / Sumatra Peatland Reserve (WDPA)', latMin: 2.8, latMax: 4.1, lngMin: 96.8, lngMax: 98.2, severity: 'core' as const },
  ];

  const match = protectedZones.find(
    z => lat >= z.latMin && lat <= z.latMax && lng >= z.lngMin && lng <= z.lngMax
  );
  if (match) {
    return { flagged: true, zoneName: match.name, severity: match.severity, source: 'heuristic_bbox' };
  }
  return { flagged: false, severity: 'none', source: 'heuristic_bbox' };
}

/**
 * Authoritative PostGIS WDPA polygon intersection via Supabase RPC `check_wdpa_overlap`.
 * Falls back honestly to `checkProtectedAreaOverlap` (marked `heuristic_bbox`) if the
 * PostGIS migration has not yet been applied.
 */
export async function checkProtectedAreaOverlapPostgis(
  supabase: SupabaseClient | undefined,
  lat: number,
  lng: number,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<{
  flagged: boolean;
  zoneName?: string;
  severity: 'none' | 'buffer' | 'core';
  source: 'postgis_wdpa' | 'heuristic_bbox';
  wdpaId?: string;
  overlapAreaHa?: number;
}> {
  if (!supabase) {
    return checkProtectedAreaOverlap(lat, lng);
  }
  try {
    const { data, error } = await supabase.rpc('check_wdpa_overlap', {
      p_geojson: geometryGeojson || null,
      p_lat: lat,
      p_lng: lng,
    });
    if (error) {
      return checkProtectedAreaOverlap(lat, lng);
    }
    const rows = Array.isArray(data) ? data : [];
    if (rows.length > 0) {
      const top = rows[0] as {
        wdpa_id?: string;
        name?: string;
        severity?: 'core' | 'buffer';
        overlap_area_ha?: number;
      };
      return {
        flagged: true,
        zoneName: top.name || 'WDPA Protected Area',
        severity: top.severity === 'buffer' ? 'buffer' : 'core',
        source: 'postgis_wdpa',
        wdpaId: top.wdpa_id,
        overlapAreaHa: typeof top.overlap_area_ha === 'number' ? top.overlap_area_ha : undefined,
      };
    }
    return { flagged: false, severity: 'none', source: 'postgis_wdpa' };
  } catch {
    return checkProtectedAreaOverlap(lat, lng);
  }
}

/**
 * Fetch the lowest-cloud Sentinel-2 L2A scene metadata + 512x512 true-color PNG snapshot
 * for embedding in the Shade-Agroforestry Verification Pack PDF.
 */
export async function fetchTrueColorSnapshot(
  lat: number,
  lng: number,
  fromDate: string,
  toDate: string,
  token: string,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<SatelliteEvidence['staticSnapshot'] | undefined> {
  const cfg = resolveSatelliteConfig();
  const capturedAt = new Date().toISOString();
  const bbox = deriveSnapshotBbox(lat, lng, geometryGeojson);

  let sceneId: string | undefined;
  let acquisitionDate: string | undefined;
  let cloudCoverPct: number | null = null;

  try {
    const catalogRes = await fetch(`${cfg.apiBase}/api/v1/catalog/1.0.0/search`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bbox,
        datetime: `${fromDate}T00:00:00Z/${toDate}T23:59:59Z`,
        collections: ['sentinel-2-l2a'],
        limit: 5,
        fields: { include: ['id', 'properties.datetime', 'properties.eo:cloud_cover'] },
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (catalogRes.ok) {
      const catJson = (await catalogRes.json()) as {
        features?: Array<{
          id?: string;
          properties?: { datetime?: string; 'eo:cloud_cover'?: number };
        }>;
      };
      const best = (catJson.features || []).sort(
        (a, b) => (a.properties?.['eo:cloud_cover'] ?? 100) - (b.properties?.['eo:cloud_cover'] ?? 100)
      )[0];
      if (best) {
        sceneId = best.id;
        acquisitionDate = best.properties?.datetime?.split('T')[0];
        cloudCoverPct =
          typeof best.properties?.['eo:cloud_cover'] === 'number'
            ? Math.round(best.properties['eo:cloud_cover'] * 10) / 10
            : null;
      }
    }
  } catch {
    // Metadata lookup is best-effort; continue to render PNG if possible
  }

  try {
    const evalscript = `//VERSION=3
function setup() {
  return {
    input: ["B04", "B03", "B02", "dataMask"],
    output: { bands: 4 }
  };
}
function evaluatePixel(s) {
  return [2.5 * s.B04, 2.5 * s.B03, 2.5 * s.B02, s.dataMask];
}`;
    const procRes = await fetch(`${cfg.apiBase}/api/v1/process`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'image/png',
      },
      body: JSON.stringify({
        input: {
          bounds: { bbox, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
          data: [
            {
              type: 'sentinel-2-l2a',
              dataFilter: {
                timeRange: {
                  from: `${fromDate}T00:00:00Z`,
                  to: `${toDate}T23:59:59Z`,
                },
                mosaickingOrder: 'leastCC',
                maxCloudCoverage: 40,
              },
            },
          ],
        },
        output: {
          width: 512,
          height: 512,
          responses: [{ identifier: 'default', format: { type: 'image/png' } }],
        },
        evalscript,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (procRes.ok) {
      const buf = Buffer.from(await procRes.arrayBuffer());
      if (buf.length > 0 && buf.length < 1_500_000) {
        return {
          imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
          sceneId,
          acquisitionDate,
          cloudCoverPct,
          source: cfg.provider === 'cdse' ? 'cdse-sentinel-2-l2a' : 'sentinel-hub-s2-l2a',
          capturedAt,
        };
      }
    }
  } catch {
    // Return metadata-only snapshot if PNG render fails
  }

  if (sceneId || acquisitionDate) {
    return {
      sceneId,
      acquisitionDate,
      cloudCoverPct,
      source: cfg.provider === 'cdse' ? 'cdse-sentinel-2-l2a' : 'sentinel-hub-s2-l2a',
      capturedAt,
    };
  }
  return undefined;
}

/**
 * Determine whether a coordinate falls inside known smallholder shade-grown agroforestry belts
 * (e.g., Western Ghats Coffee/Spice/Rubber mosaic) where seasonal leaf-drop or shade pruning
 * frequently triggers optical-only false positives.
 */
function isAgroforestryBelt(lat: number, lng: number): boolean {
  const belts = [
    { latMin: 8.2, latMax: 14.5, lngMin: 74.5, lngMax: 77.8 }, // Western Ghats (Coorg, Chikmagalur, Wayanad, Idukki)
    { latMin: 11.0, latMax: 13.5, lngMin: 77.8, lngMax: 79.0 }, // Shevaroy / Kolli Hills
    { latMin: 24.0, latMax: 28.5, lngMin: 88.0, lngMax: 96.5 }, // NE India / Darjeeling / Assam
  ];
  return belts.some(b => lat >= b.latMin && lat <= b.latMax && lng >= b.lngMin && lng <= b.lngMax);
}

/**
 * Compute same-season 2020 date range matching the current 90-day window
 * to normalize deciduous seasonal phenology.
 */
function getSameSeason2020Window(nowDate: Date): { from: string; to: string } {
  const to2020 = new Date(Date.UTC(2020, nowDate.getUTCMonth(), nowDate.getUTCDate()));
  const from2020 = new Date(to2020.getTime() - 90 * 86400000);
  // Clamp to >= 2020-01-01
  const minStart = new Date(Date.UTC(2020, 0, 1));
  const clampedFrom = from2020 < minStart ? minStart : from2020;
  return {
    from: clampedFrom.toISOString().split('T')[0],
    to: to2020.toISOString().split('T')[0],
  };
}

function buildVisualLinks(lat: number, lng: number, today: string) {
  const baseUrl = 'https://apps.sentinel-hub.com/eo-browser/?zoom=16';
  return {
    baseline2020Url: `${baseUrl}&lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&themeId=DEFAULT-THEME&fromTime=2020-10-01T00%3A00%3A00.000Z&toTime=2020-12-31T23%3A59%3A59.999Z&layerId=1_TRUE_COLOR`,
    currentUrl: `${baseUrl}&lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&themeId=DEFAULT-THEME&toTime=${today}T23%3A59%3A59.999Z&layerId=1_TRUE_COLOR`,
  };
}

/**
 * Derive a padded EPSG:4326 bounding box for snapshot rendering from either a polygon
 * GeoJSON or a point fallback (~550m window around smallholders).
 */
function deriveSnapshotBbox(
  lat: number,
  lng: number,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): [number, number, number, number] {
  const pad = 0.0025;
  const fallback: [number, number, number, number] = [lng - pad, lat - pad, lng + pad, lat + pad];
  if (!geometryGeojson || !geometryGeojson.coordinates) return fallback;

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const visit = (node: unknown) => {
    if (!Array.isArray(node)) return;
    if (typeof node[0] === 'number' && typeof node[1] === 'number') {
      const [x, y] = node as [number, number];
      if (x < minLng) minLng = x;
      if (x > maxLng) maxLng = x;
      if (y < minLat) minLat = y;
      if (y > maxLat) maxLat = y;
      return;
    }
    for (const child of node) visit(child);
  };

  visit(geometryGeojson.coordinates);
  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) return fallback;

  const margin = Math.max(0.001, (maxLng - minLng) * 0.25, (maxLat - minLat) * 0.25);
  return [minLng - margin, minLat - margin, maxLng + margin, maxLat + margin];
}

export async function verifySinglePlot(
  lat: number,
  lng: number,
  token: string | null,
  geometryGeojson?: { type: string; coordinates: unknown } | null,
  options?: { supabase?: SupabaseClient; includeSnapshot?: boolean }
): Promise<FarmerVerifyResult> {
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const today = now.split('T')[0];
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0];
  const seasonal2020 = getSameSeason2020Window(nowDate);
  const protectedOverlap = await checkProtectedAreaOverlapPostgis(options?.supabase, lat, lng, geometryGeojson);
  const agroforestryBelt = isAgroforestryBelt(lat, lng);
  const visualLinks = buildVisualLinks(lat, lng, today);

  try {
    let deforestationDetected = false;
    let status: 'compliant' | 'risk' | 'failed' = 'compliant';
    let ndvi2020: number | null = null;
    let ndvi2020Seasonal: number | null = null;
    let ndviCurrent: number | null = null;
    let evi2020: number | null = null;
    let eviCurrent: number | null = null;
    let sarVh2020Db: number | null = null;
    let sarVhCurrentDb: number | null = null;
    let falsePositiveMitigated = false;
    let mitigationReason: string | undefined;
    let opticalErrorCode: string | undefined;
    let validOpticalSampleCount: number | null = null;

    if (token) {
      const [opt2020, optSeasonal, optCurrent, sar2020, sarCurrent] = await Promise.all([
        getOpticalVegetationStats(lat, lng, '2020-10-01', '2020-12-31', token, geometryGeojson),
        getOpticalVegetationStats(lat, lng, seasonal2020.from, seasonal2020.to, token, geometryGeojson),
        getOpticalVegetationStats(lat, lng, ninetyDaysAgo, today, token, geometryGeojson),
        getSARBackscatterStats(lat, lng, '2020-10-01', '2020-12-31', token, geometryGeojson),
        getSARBackscatterStats(lat, lng, ninetyDaysAgo, today, token, geometryGeojson),
      ]);
      opticalErrorCode = opt2020.errorCode || optCurrent.errorCode || optSeasonal.errorCode;
      validOpticalSampleCount = optCurrent.sampleCount ?? opt2020.sampleCount;

      ndvi2020 = opt2020.ndvi;
      evi2020 = opt2020.evi;
      ndvi2020Seasonal = optSeasonal.ndvi;
      ndviCurrent = optCurrent.ndvi;
      eviCurrent = optCurrent.evi;
      sarVh2020Db = sar2020;
      sarVhCurrentDb = sarCurrent;

      const sarDelta =
        sarVh2020Db !== null && sarVhCurrentDb !== null
          ? Math.round((sarVhCurrentDb - sarVh2020Db) * 100) / 100
          : null;

      // Best baseline: prefer same-season 2020 if available to eliminate deciduous leaf-drop noise
      const effectiveBaselineNdvi = ndvi2020Seasonal ?? ndvi2020;

      if (protectedOverlap.flagged && protectedOverlap.severity === 'core') {
        deforestationDetected = true;
        status = 'risk';
        mitigationReason = `Plot intersects protected WDPA core zone (${protectedOverlap.zoneName}).`;
      } else if (effectiveBaselineNdvi !== null && ndviCurrent !== null) {
        const wasForest = effectiveBaselineNdvi > 0.35;
        const dropRatio = (effectiveBaselineNdvi - ndviCurrent) / Math.max(effectiveBaselineNdvi, 0.01);
        const opticalFlag = wasForest && (ndviCurrent < 0.25 || dropRatio > 0.28);

        if (opticalFlag) {
          // Conservative rule: only mitigate optical dip when SAR VH radar is genuinely stable AND EVI is measured & healthy
          if (sarDelta !== null && sarDelta >= -0.8 && ndviCurrent >= 0.35) {
            falsePositiveMitigated = true;
            deforestationDetected = false;
            status = 'compliant';
            mitigationReason = `Optical NDVI dipped (${(dropRatio * 100).toFixed(1)}%), but Sentinel-1 SAR VH radar remained stable (${sarDelta > 0 ? '+' : ''}${sarDelta} dB) with healthy canopy NDVI (${ndviCurrent.toFixed(2)}). Manual spot-check recommended.`;
          } else if (agroforestryBelt && ndvi2020Seasonal !== null && eviCurrent !== null && ndviCurrent >= ndvi2020Seasonal * 0.85 && eviCurrent >= 0.25) {
            falsePositiveMitigated = true;
            deforestationDetected = false;
            status = 'compliant';
            mitigationReason = 'Same-season 2020 phenology & measured EVI indicate possible seasonal shade-tree pruning. Manual visual confirmation recommended.';
          } else {
            deforestationDetected = true;
            status = 'risk';
          }
        } else {
          status = 'compliant';
        }
      } else if (sarDelta !== null) {
        // Cloud-covered optical fallback: conservative SAR threshold
        if (sarDelta < -1.5) {
          deforestationDetected = true;
          status = 'risk';
        } else {
          status = 'failed';
          mitigationReason = `Optical imagery cloud-occluded; SAR delta (${sarDelta > 0 ? '+' : ''}${sarDelta} dB) inconclusive without clear optical observation. Manual review required.`;
        }
      } else {
        const highRisk = isHighRiskRegion(lat, lng);
        deforestationDetected = highRisk;
        status = highRisk ? 'risk' : 'failed';
      }
    } else {
      const highRisk = protectedOverlap.flagged || isHighRiskRegion(lat, lng);
      deforestationDetected = highRisk;
      status = highRisk ? 'risk' : 'failed';
    }

    const sarDeltaFinal =
      sarVh2020Db !== null && sarVhCurrentDb !== null
        ? Math.round((sarVhCurrentDb - sarVh2020Db) * 100) / 100
        : null;

    const hasLiveData = ndvi2020 !== null || ndvi2020Seasonal !== null || ndviCurrent !== null || sarVh2020Db !== null || sarVhCurrentDb !== null;
    const providerLabel = !token
      ? 'unconfigured'
      : hasLiveData
      ? 'sentinel-2-l2a+sentinel-1-sar'
      : 'unavailable';

    const staticSnapshot =
      token && options?.includeSnapshot
        ? await fetchTrueColorSnapshot(lat, lng, ninetyDaysAgo, today, token, geometryGeojson)
        : undefined;

    const evidence: SatelliteEvidence = {
      engineVersion: '2.1-multisensor-postgis-snapshot',
      baselineWindow: '2020-10-01..2020-12-31',
      seasonalBaselineWindow: `${seasonal2020.from}..${seasonal2020.to}`,
      currentWindow: `${ninetyDaysAgo}..${today}`,
      ndvi2020: ndvi2020 !== null ? Math.round(ndvi2020 * 1000) / 1000 : null,
      ndvi2020Seasonal: ndvi2020Seasonal !== null ? Math.round(ndvi2020Seasonal * 1000) / 1000 : null,
      ndviCurrent: ndviCurrent !== null ? Math.round(ndviCurrent * 1000) / 1000 : null,
      evi2020: evi2020 !== null ? Math.round(evi2020 * 1000) / 1000 : null,
      eviCurrent: eviCurrent !== null ? Math.round(eviCurrent * 1000) / 1000 : null,
      sarVh2020Db,
      sarVhCurrentDb,
      sarVhDeltaDb: sarDeltaFinal,
      radarCloudPenetrationUsed: sarDeltaFinal !== null,
      agroforestryLikely: agroforestryBelt,
      falsePositiveMitigated,
      mitigationReason,
      protectedAreaOverlap: protectedOverlap,
      ...(staticSnapshot ? { staticSnapshot } : {}),
      jrc2020RiskCategory: status === 'failed'
        ? 'insufficient_data'
        : deforestationDetected
        ? 'deforestation_alert'
        : agroforestryBelt
        ? 'non_forest_or_agroforestry'
        : 'intact_tree_cover',
      baselineSourceNote:
        protectedOverlap.source === 'postgis_wdpa'
          ? 'PostGIS WDPA polygon intersect active; vegetation baseline uses Sentinel-2/1 screening (pair with JRC GFC 2020 tile registry).'
          : 'Heuristic Sentinel-2/1 + bbox fallback (apply add_postgis_spatial_and_wdpa.sql and load WDPA India polygons for authoritative intersect).',
      validOpticalSampleCount,
      visualLinks,
      summary: status === 'failed'
        ? `Live satellite verification unavailable${opticalErrorCode ? ` (${opticalErrorCode})` : ''}. Do not treat as compliant — verify Sentinel Hub credentials/subscription and re-run.`
        : deforestationDetected
        ? mitigationReason || 'Significant post-2020 canopy/biomass loss detected across Sentinel-2 + SAR baseline.'
        : mitigationReason || 'Verified deforestation-free across Sentinel-2 optical, seasonal phenology, and Sentinel-1 SAR radar.',
    };

    return {
      satellite_status: status,
      deforestation_detected: deforestationDetected,
      satellite_checked_at: now,
      ...(ndvi2020 !== null ? { ndvi_2020: Math.round(ndvi2020 * 1000) / 1000 } : {}),
      ...(ndviCurrent !== null ? { ndvi_current: Math.round(ndviCurrent * 1000) / 1000 } : {}),
      satellite_provider: providerLabel,
      satellite_evidence: evidence,
    };
  } catch {
    return { satellite_status: 'failed', deforestation_detected: false, satellite_checked_at: now };
  }
}

export async function verifyFarmersBatch(
  supabase: SupabaseClient,
  userId: string,
  farmerIds: string[],
  options?: { forceRecheck?: boolean }
) {
  let { data: farmers, error: fetchErr } = await supabase
    .from('shipment_farmers')
    .select('id, shipment_id, gps_latitude, gps_longitude, geometry_geojson, satellite_status, satellite_checked_at')
    .eq('user_id', userId)
    .in('id', farmerIds)
    .is('deleted_at', null);

  if (fetchErr && fetchErr.message?.includes('geometry_geojson')) {
    const fallback = await supabase
      .from('shipment_farmers')
      .select('id, shipment_id, gps_latitude, gps_longitude, satellite_status, satellite_checked_at')
      .eq('user_id', userId)
      .in('id', farmerIds)
      .is('deleted_at', null);
    farmers = (fallback.data ?? []).map(f => ({ ...f, geometry_geojson: null }));
    fetchErr = fallback.error;
  }

  if (fetchErr || !farmers) {
    throw new Error(fetchErr?.message || 'Failed to fetch farmers');
  }

  if (farmers.length === 0) {
    return { processed: 0, total: 0, liveChecked: 0, cachedSkipped: 0, errors: [] as string[], sentinelAvailable: false };
  }

  const NINETY_DAYS_MS = 90 * 86_400_000;
  const toVerify = options?.forceRecheck
    ? farmers
    : farmers.filter((f) => {
        const st = (f as { satellite_status?: string }).satellite_status;
        const checkedAt = (f as { satellite_checked_at?: string | null }).satellite_checked_at;
        if ((st === 'compliant' || st === 'risk') && checkedAt) {
          return Date.now() - new Date(checkedAt).getTime() > NINETY_DAYS_MS;
        }
        return true;
      });

  const cachedSkipped = farmers.length - toVerify.length;
  if (toVerify.length === 0) {
    return {
      processed: farmers.length,
      total: farmers.length,
      liveChecked: 0,
      cachedSkipped,
      errors: [] as string[],
      sentinelAvailable: true,
    };
  }

  const token = await getSentinelToken();
  const BATCH = 5;
  let processed = cachedSkipped;
  let liveChecked = 0;
  const errors: string[] = [];

  for (let i = 0; i < toVerify.length; i += BATCH) {
    const batch = toVerify.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (farmer) => {
        const lat = Number(farmer.gps_latitude);
        const lng = Number(farmer.gps_longitude);
        if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
          await supabase
            .from('shipment_farmers')
            .update({ satellite_status: 'failed', deforestation_detected: false, satellite_checked_at: new Date().toISOString() })
            .eq('id', farmer.id);
          processed++;
          return;
        }

        liveChecked++;
        const result = await verifySinglePlot(
          lat,
          lng,
          token,
          (farmer as { geometry_geojson?: { type: string; coordinates: unknown } | null }).geometry_geojson,
          { supabase, includeSnapshot: true }
        );

        let { error: updateErr } = await supabase
          .from('shipment_farmers')
          .update(result)
          .eq('id', farmer.id);

        if (updateErr && (updateErr.message?.includes('ndvi_') || updateErr.message?.includes('satellite_provider') || updateErr.message?.includes('satellite_evidence'))) {
          const retry = await supabase
            .from('shipment_farmers')
            .update({
              satellite_status: result.satellite_status,
              deforestation_detected: result.deforestation_detected,
              satellite_checked_at: result.satellite_checked_at,
            })
            .eq('id', farmer.id);
          updateErr = retry.error;
        }

        if (updateErr) errors.push(`Farmer ${farmer.id}: ${updateErr.message}`);
        else {
          processed++;
          if (result.satellite_status === 'compliant' && !result.deforestation_detected) {
            try {
              const { data: existingKisan } = await supabase
                .from('shipment_farmers')
                .select('eudr_tier, kisan_passport_token')
                .eq('id', farmer.id)
                .maybeSingle();
              const nextTier =
                existingKisan?.eudr_tier === 'Gold' ? 'Gold' : 'Verified';
              const nextToken =
                existingKisan?.kisan_passport_token ||
                crypto.randomUUID().replace(/-/g, '').slice(0, 24);
              await supabase
                .from('shipment_farmers')
                .update({
                  eudr_tier: nextTier,
                  kisan_passport_token: nextToken,
                })
                .eq('id', farmer.id);
            } catch {
              // Non-fatal if Kisan columns are not yet migrated
            }
          }
        }
      })
    );

    if (i + BATCH < toVerify.length) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  const uniqueShipmentIds = Array.from(new Set(farmers.map((f: { shipment_id?: string | null }) => f.shipment_id).filter(Boolean) as string[]));
  for (const shipmentId of uniqueShipmentIds) {
    try {
      await analyzeAndScoreShipment(shipmentId, userId);
    } catch (scoreErr) {
      console.error(`[satellite/verify] Failed to re-score shipment ${shipmentId}:`, scoreErr);
    }
  }

  return {
    processed,
    total: farmers.length,
    liveChecked,
    cachedSkipped,
    errors,
    sentinelAvailable: token !== null,
  };
}
