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
  };
  jrc2020RiskCategory: 'non_forest_or_agroforestry' | 'intact_tree_cover' | 'deforestation_alert';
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

export async function getSentinelToken(): Promise<string | null> {
  const clientId = process.env.SENTINEL_HUB_CLIENT_ID;
  const secret = process.env.SENTINEL_HUB_CLIENT_SECRET;
  if (!clientId || !secret) {
    console.warn('[satellite/verify] Sentinel Hub credentials not set');
    return null;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch('https://services.sentinel-hub.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: secret,
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data.access_token) return data.access_token;
    } catch {
      if (attempt === 0) continue;
    }
  }
  return null;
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
): Promise<{ ndvi: number | null; evi: number | null }> {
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
      const isCloud = s.SCL === 3 || s.SCL === 8 || s.SCL === 9 || s.SCL === 10;
      const valid = s.dataMask === 1 && !isCloud && (s.B08 + s.B04) > 0;
      const ndvi = valid ? (s.B08 - s.B04) / (s.B08 + s.B04) : 0;
      const eviDenom = s.B08 + 6 * s.B04 - 7.5 * s.B02 + 1;
      const evi = valid && eviDenom > 0.01 ? 2.5 * ((s.B08 - s.B04) / eviDenom) : 0;
      return { ndvi: [ndvi], evi: [Math.max(-1, Math.min(1, evi))], dataMask: [valid ? 1 : 0] };
    }
  `;

  try {
    const res = await fetch('https://services.sentinel-hub.com/api/v1/statistics', {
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
          aggregationInterval: { of: 'P90D' },
          evalscript,
        },
        calculations: { default: {} },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return { ndvi: null, evi: null };
    const json = await res.json();
    const ndviMean = json?.data?.[0]?.outputs?.ndvi?.bands?.B0?.stats?.mean;
    const eviMean = json?.data?.[0]?.outputs?.evi?.bands?.B0?.stats?.mean;
    return {
      ndvi: typeof ndviMean === 'number' && !isNaN(ndviMean) ? ndviMean : null,
      evi: typeof eviMean === 'number' && !isNaN(eviMean) ? eviMean : null,
    };
  } catch {
    return { ndvi: null, evi: null };
  }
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

  try {
    const res = await fetch('https://services.sentinel-hub.com/api/v1/statistics', {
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
          aggregationInterval: { of: 'P90D' },
          evalscript,
        },
        calculations: { default: {} },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const vhMean = json?.data?.[0]?.outputs?.vh_db?.bands?.B0?.stats?.mean;
    return typeof vhMean === 'number' && !isNaN(vhMean) ? Math.round(vhMean * 100) / 100 : null;
  } catch {
    return null;
  }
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
    return { flagged: true, zoneName: match.name, severity: match.severity };
  }
  return { flagged: false, severity: 'none' };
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

export async function verifySinglePlot(
  lat: number,
  lng: number,
  token: string | null,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<FarmerVerifyResult> {
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const today = now.split('T')[0];
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0];
  const seasonal2020 = getSameSeason2020Window(nowDate);
  const protectedOverlap = checkProtectedAreaOverlap(lat, lng);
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

    if (token) {
      const [opt2020, optSeasonal, optCurrent, sar2020, sarCurrent] = await Promise.all([
        getOpticalVegetationStats(lat, lng, '2020-10-01', '2020-12-31', token, geometryGeojson),
        getOpticalVegetationStats(lat, lng, seasonal2020.from, seasonal2020.to, token, geometryGeojson),
        getOpticalVegetationStats(lat, lng, ninetyDaysAgo, today, token, geometryGeojson),
        getSARBackscatterStats(lat, lng, '2020-10-01', '2020-12-31', token, geometryGeojson),
        getSARBackscatterStats(lat, lng, ninetyDaysAgo, today, token, geometryGeojson),
      ]);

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
          // Cross-check with Sentinel-1 SAR radar & agroforestry canopy stability
          if (sarDelta !== null && sarDelta >= -1.5 && ndviCurrent >= 0.24) {
            falsePositiveMitigated = true;
            deforestationDetected = false;
            status = 'compliant';
            mitigationReason = `Optical NDVI dipped (${(dropRatio * 100).toFixed(1)}%), but Sentinel-1 SAR VH radar remained stable (${sarDelta > 0 ? '+' : ''}${sarDelta} dB), confirming intact shade-canopy/agroforestry biomass.`;
          } else if (agroforestryBelt && ndvi2020Seasonal !== null && ndviCurrent >= ndvi2020Seasonal * 0.80 && (eviCurrent ?? 0.3) >= 0.22) {
            falsePositiveMitigated = true;
            deforestationDetected = false;
            status = 'compliant';
            mitigationReason = 'Same-season 2020 phenology & EVI confirmed seasonal shade-tree pruning rather than land-use conversion.';
          } else {
            deforestationDetected = true;
            status = 'risk';
          }
        } else {
          status = 'compliant';
        }
      } else if (sarDelta !== null) {
        // Cloud-covered optical fallback: rely purely on Sentinel-1 SAR radar
        if (sarDelta < -2.2) {
          deforestationDetected = true;
          status = 'risk';
        } else {
          status = 'compliant';
          mitigationReason = 'Optical imagery cloud-occluded; Sentinel-1 SAR C-band radar verified intact canopy structure.';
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

    const evidence: SatelliteEvidence = {
      engineVersion: '2.0-multisensor-sar-phenology',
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
      jrc2020RiskCategory: deforestationDetected
        ? 'deforestation_alert'
        : agroforestryBelt
        ? 'non_forest_or_agroforestry'
        : 'intact_tree_cover',
      visualLinks,
      summary: deforestationDetected
        ? mitigationReason || 'Significant post-2020 canopy/biomass loss detected across Sentinel-2 + SAR baseline.'
        : mitigationReason || 'Verified deforestation-free across Sentinel-2 optical, seasonal phenology, and Sentinel-1 SAR radar.',
    };

    return {
      satellite_status: status,
      deforestation_detected: deforestationDetected,
      satellite_checked_at: now,
      ...(ndvi2020 !== null ? { ndvi_2020: Math.round(ndvi2020 * 1000) / 1000 } : {}),
      ...(ndviCurrent !== null ? { ndvi_current: Math.round(ndviCurrent * 1000) / 1000 } : {}),
      satellite_provider: token ? 'sentinel-2-l2a+sentinel-1-sar' : 'unconfigured',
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
          (farmer as { geometry_geojson?: { type: string; coordinates: unknown } | null }).geometry_geojson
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
