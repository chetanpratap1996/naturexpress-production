import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { analyzeAndScoreShipment } from '@/lib/shipmentScorer';

// Allow up to 5 minutes for batch satellite checks
export const maxDuration = 300;
export const dynamic = 'force-dynamic';

// ─── Supabase admin client (service role so we can write back) ────────────────
function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.includes('YOUR_')) {
    throw new Error('Supabase configuration missing or invalid. Please set SUPABASE_SERVICE_ROLE_KEY in .env.local');
  }
  return createClient(url, key);
}

// ─── Sentinel Hub token ───────────────────────────────────────────────────────
async function getSentinelToken(): Promise<string | null> {
  const clientId = process.env.SENTINEL_HUB_CLIENT_ID;
  const secret   = process.env.SENTINEL_HUB_CLIENT_SECRET;
  if (!clientId || !secret) {
    console.warn('[satellite/verify] Sentinel Hub credentials not set — using geographic fallback');
    return null;
  }
  try {
    const res = await fetch('https://services.sentinel-hub.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: secret,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      console.error('[satellite/verify] Sentinel auth failed:', res.status, await res.text());
      return null;
    }
    const data = await res.json();
    return data.access_token ?? null;
  } catch (err) {
    console.error('[satellite/verify] Sentinel auth error:', err);
    return null;
  }
}

// ─── Cloud-masked NDVI via Sentinel Hub Statistical API (90-day composite) ─────
async function getNDVIStats(
  lat: number,
  lng: number,
  fromDate: string,
  toDate: string,
  token: string,
  geometryGeojson?: { type: string; coordinates: unknown } | null
): Promise<number | null> {
  const bounds =
    geometryGeojson && (geometryGeojson.type === 'Polygon' || geometryGeojson.type === 'MultiPolygon')
      ? { geometry: geometryGeojson, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } }
      : { bbox: [lng - 0.001, lat - 0.001, lng + 0.001, lat + 0.001], properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } };

  const evalscript = `
    //VERSION=3
    function setup() {
      return {
        input: [{ bands: ["B04", "B08", "SCL", "dataMask"] }],
        output: [
          { id: "ndvi", bands: 1, sampleType: "FLOAT32" },
          { id: "dataMask", bands: 1 }
        ]
      };
    }
    function evaluatePixel(s) {
      // Mask clouds, cloud shadows, cirrus (SCL 3, 8, 9, 10)
      const isCloud = s.SCL === 3 || s.SCL === 8 || s.SCL === 9 || s.SCL === 10;
      const valid = s.dataMask === 1 && !isCloud && (s.B08 + s.B04) > 0;
      const ndvi = valid ? (s.B08 - s.B04) / (s.B08 + s.B04) : 0;
      return { ndvi: [ndvi], dataMask: [valid ? 1 : 0] };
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
              maxCloudCoverage: 40,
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
    if (!res.ok) {
      console.warn('[satellite/verify] Statistical API failed:', res.status);
      return null;
    }
    const json = await res.json();
    const mean = json?.data?.[0]?.outputs?.ndvi?.bands?.B0?.stats?.mean;
    return typeof mean === 'number' && !isNaN(mean) ? mean : null;
  } catch (err) {
    console.warn('[satellite/verify] NDVI stats error:', err);
    return null;
  }
}

// ─── Geographic high-risk zone check (fallback when Sentinel is unavailable) ──
function isHighRiskRegion(lat: number, lng: number): boolean {
  const zones = [
    { latMin: -10, latMax: 5,  lngMin: -75, lngMax: -50 },  // Amazon Basin
    { latMin: -5,  latMax: 10, lngMin: 95,  lngMax: 125 },  // SE Asia
    { latMin: -5,  latMax: 10, lngMin: 10,  lngMax: 30  },  // Central Africa
  ];
  return zones.some(z => lat >= z.latMin && lat <= z.latMax && lng >= z.lngMin && lng <= z.lngMax);
}

// ─── Check one farmer ─────────────────────────────────────────────────────────
async function checkFarmer(
  farmerId: string,
  lat: number,
  lng: number,
  token: string | null,
  geometryGeojson?: { type: string; coordinates: unknown } | null,
): Promise<{
  satellite_status: 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
  satellite_checked_at: string;
  ndvi_2020?: number;
  ndvi_current?: number;
  satellite_provider?: string;
}> {
  const now = new Date().toISOString();
  const today = now.split('T')[0];
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0];

  try {
    let deforestationDetected = false;
    let status: 'compliant' | 'risk' | 'failed' = 'compliant';
    let ndvi2020: number | null = null;
    let ndviCurrent: number | null = null;

    if (token) {
      // Cloud-masked 90-day composite: EUDR baseline (Q4 2020) vs latest 90 days
      [ndvi2020, ndviCurrent] = await Promise.all([
        getNDVIStats(lat, lng, '2020-10-01', '2020-12-31', token, geometryGeojson),
        getNDVIStats(lat, lng, ninetyDaysAgo, today, token, geometryGeojson),
      ]);

      if (ndvi2020 !== null && ndviCurrent !== null) {
        // Shade-grown agroforestry aware threshold:
        // Flag risk only if plot had forest/dense canopy in 2020 (>0.35) AND lost >28% canopy or dropped below 0.25
        const wasForest = ndvi2020 > 0.35;
        const dropRatio = (ndvi2020 - ndviCurrent) / Math.max(ndvi2020, 0.01);
        if (wasForest && (ndviCurrent < 0.25 || dropRatio > 0.28)) {
          deforestationDetected = true;
          status = 'risk';
        } else {
          status = 'compliant';
        }
        console.log(`[satellite/verify] Farmer ${farmerId}: NDVI 2020=${ndvi2020.toFixed(3)}, current=${ndviCurrent.toFixed(3)}, status=${status}`);
      } else {
        console.warn(`[satellite/verify] Farmer ${farmerId}: NDVI null, deferring verification`);
        const highRisk = isHighRiskRegion(lat, lng);
        deforestationDetected = highRisk;
        status = highRisk ? 'risk' : 'failed';
      }
    } else {
      const highRisk = isHighRiskRegion(lat, lng);
      deforestationDetected = highRisk;
      status = highRisk ? 'risk' : 'failed';
    }

    return {
      satellite_status: status,
      deforestation_detected: deforestationDetected,
      satellite_checked_at: now,
      ...(ndvi2020 !== null ? { ndvi_2020: Math.round(ndvi2020 * 1000) / 1000 } : {}),
      ...(ndviCurrent !== null ? { ndvi_current: Math.round(ndviCurrent * 1000) / 1000 } : {}),
      satellite_provider: token ? 'sentinel-2-l2a-statistical' : 'unconfigured',
    };
  } catch (err) {
    console.error(`[satellite/verify] Farmer ${farmerId} check error:`, err);
    return { satellite_status: 'failed', deforestation_detected: false, satellite_checked_at: now };
  }
}

// ─── POST /api/satellite/verify ───────────────────────────────────────────────
// Body: { farmerIds: string[], userId?: string }
export async function POST(request: Request) {
  let body: { farmerIds?: string[]; userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const bearerToken = authHeader.slice(7);
  const isCron = Boolean(process.env.CRON_SECRET && bearerToken === process.env.CRON_SECRET);

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    console.error('[satellite/verify] Config error:', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  let userId: string | undefined;
  if (isCron) {
    userId = body.userId;
  } else {
    const { data: { user }, error: authErr } = await supabase.auth.getUser(bearerToken);
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    userId = user.id;
  }

  const { farmerIds } = body;
  if (!Array.isArray(farmerIds) || farmerIds.length === 0) {
    return NextResponse.json({ error: 'farmerIds must be a non-empty array' }, { status: 400 });
  }
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  console.log(`[satellite/verify] Starting check for ${farmerIds.length} farmers, user=${userId}`);

  // Fetch farmer coordinates from DB (only fetch rows belonging to this user, prevents tampering)
  let { data: farmers, error: fetchErr } = await supabase
    .from('shipment_farmers')
    .select('id, shipment_id, gps_latitude, gps_longitude, geometry_geojson')
    .eq('user_id', userId)
    .in('id', farmerIds)
    .is('deleted_at', null);

  // Graceful fallback if geometry_geojson migration hasn't been applied yet
  if (fetchErr && fetchErr.message?.includes('geometry_geojson')) {
    const fallback = await supabase
      .from('shipment_farmers')
      .select('id, shipment_id, gps_latitude, gps_longitude')
      .eq('user_id', userId)
      .in('id', farmerIds)
      .is('deleted_at', null);
    farmers = (fallback.data ?? []).map(f => ({ ...f, geometry_geojson: null }));
    fetchErr = fallback.error;
  }

  if (fetchErr || !farmers) {
    console.error('[satellite/verify] Fetch error:', fetchErr);
    return NextResponse.json({ error: 'Failed to fetch farmers' }, { status: 500 });
  }

  if (farmers.length === 0) {
    return NextResponse.json({ processed: 0, message: 'No valid farmers found for this user' });
  }

  // Get Sentinel token once for the whole batch
  const token = await getSentinelToken();

  // Process in batches of 5 to avoid Sentinel rate limits
  const BATCH = 5;
  let processed = 0;
  const errors: string[] = [];

  for (let i = 0; i < farmers.length; i += BATCH) {
    const batch = farmers.slice(i, i + BATCH);

    await Promise.all(batch.map(async (farmer) => {
      const lat = Number(farmer.gps_latitude);
      const lng = Number(farmer.gps_longitude);

      // Skip farmers without valid GPS — NEVER mark missing GPS as compliant under EUDR
      if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
        console.warn(`[satellite/verify] Farmer ${farmer.id}: no valid GPS — marking failed`);
        await supabase
          .from('shipment_farmers')
          .update({ satellite_status: 'failed', deforestation_detected: false, satellite_checked_at: new Date().toISOString() })
          .eq('id', farmer.id);
        processed++;
        return;
      }

      const result = await checkFarmer(farmer.id, lat, lng, token, (farmer as { geometry_geojson?: { type: string; coordinates: unknown } | null }).geometry_geojson);

      let { error: updateErr } = await supabase
        .from('shipment_farmers')
        .update(result)
        .eq('id', farmer.id);

      // Graceful fallback if new evidence columns aren't migrated yet
      if (updateErr && (updateErr.message?.includes('ndvi_') || updateErr.message?.includes('satellite_provider'))) {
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

      if (updateErr) {
        console.error(`[satellite/verify] DB update error for farmer ${farmer.id}:`, updateErr);
        errors.push(`Farmer ${farmer.id}: ${updateErr.message}`);
      } else {
        processed++;
        console.log(`[satellite/verify] Farmer ${farmer.id} updated: ${result.satellite_status}`);
      }
    }));

    // Small delay between batches to be respectful to Sentinel API rate limits
    if (i + BATCH < farmers.length) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  console.log(`[satellite/verify] Done: ${processed}/${farmers.length} processed, ${errors.length} errors`);

  if (errors.length > 0 && processed === 0) {
    return NextResponse.json({ 
      error: 'Failed to update satellite statuses. Database error or invalid permissions.', 
      details: errors 
    }, { status: 500 });
  }

  // Re-score affected shipments
  const uniqueShipmentIds = Array.from(new Set(farmers.map((f: any) => f.shipment_id).filter(Boolean)));
  for (const shipmentId of uniqueShipmentIds) {
    try {
      await analyzeAndScoreShipment(shipmentId, userId);
      console.log(`[satellite/verify] Re-scored shipment ${shipmentId}`);
    } catch (scoreErr) {
      console.error(`[satellite/verify] Failed to re-score shipment ${shipmentId}:`, scoreErr);
    }
  }

  return NextResponse.json({
    processed,
    total: farmers.length,
    errors: errors.length > 0 ? errors : undefined,
    sentinelAvailable: token !== null,
    message: `Checked ${processed} of ${farmers.length} farmers`,
  });
}
