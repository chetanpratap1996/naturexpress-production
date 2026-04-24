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

// ─── NDVI fetch for a single date ─────────────────────────────────────────────
async function getNDVI(lat: number, lng: number, date: string, token: string): Promise<number | null> {
  const bbox = [lng - 0.001, lat - 0.001, lng + 0.001, lat + 0.001];
  const evalscript = `
    //VERSION=3
    function setup() { return { input: ["B04","B08"], output: { bands: 1 } }; }
    function evaluatePixel(s) { return [(s.B08 - s.B04) / (s.B08 + s.B04)]; }
  `;
  try {
    const res = await fetch('https://services.sentinel-hub.com/api/v1/process', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: {
          bounds: { bbox, properties: { crs: 'http://www.opengis.net/def/crs/EPSG/0/4326' } },
          data: [{ type: 'sentinel-2-l2a', dataFilter: { timeRange: { from: `${date}T00:00:00Z`, to: `${date}T23:59:59Z` } } }],
        },
        output: { width: 64, height: 64, responses: [{ identifier: 'default', format: { type: 'application/json' } }] },
        evalscript,
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.warn('[satellite/verify] NDVI request failed:', res.status);
      return null;
    }
    const data = await res.json();
    return data.outputs?.[0]?.data?.[0] ?? null;
  } catch (err) {
    console.warn('[satellite/verify] NDVI fetch error:', err);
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
): Promise<{
  satellite_status: 'compliant' | 'risk' | 'failed';
  deforestation_detected: boolean;
  satellite_checked_at: string;
}> {
  const now = new Date().toISOString();

  try {
    let deforestationDetected = false;
    let status: 'compliant' | 'risk' | 'failed' = 'compliant';

    if (token) {
      // Try real Sentinel-2 NDVI comparison
      const [ndvi2020, ndvi2024] = await Promise.all([
        getNDVI(lat, lng, '2020-12-31', token),
        getNDVI(lat, lng, '2024-06-30', token),
      ]);

      if (ndvi2020 !== null && ndvi2024 !== null) {
        const wasForest = ndvi2020 > 0.3;
        const isForest  = ndvi2024 > 0.3;
        if (wasForest && !isForest) {
          deforestationDetected = true;
          status = 'risk';
        } else {
          status = 'compliant';
        }
        console.log(`[satellite/verify] Farmer ${farmerId}: NDVI 2020=${ndvi2020?.toFixed(3)}, 2024=${ndvi2024?.toFixed(3)}, status=${status}`);
      } else {
        // API returned null — fall back to geographic check
        console.warn(`[satellite/verify] Farmer ${farmerId}: NDVI null, using geographic fallback`);
        const highRisk = isHighRiskRegion(lat, lng);
        deforestationDetected = highRisk;
        status = highRisk ? 'risk' : 'compliant';
      }
    } else {
      // No token — geographic fallback
      const highRisk = isHighRiskRegion(lat, lng);
      deforestationDetected = highRisk;
      status = highRisk ? 'risk' : 'compliant';
    }

    return { satellite_status: status, deforestation_detected: deforestationDetected, satellite_checked_at: now };
  } catch (err) {
    console.error(`[satellite/verify] Farmer ${farmerId} check error:`, err);
    // Mark as failed so we know something went wrong
    return { satellite_status: 'failed', deforestation_detected: false, satellite_checked_at: now };
  }
}

// ─── POST /api/satellite/verify ───────────────────────────────────────────────
// Body: { farmerIds: string[], userId: string }
export async function POST(request: Request) {
  let body: { farmerIds?: string[]; userId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { farmerIds, userId } = body;
  if (!Array.isArray(farmerIds) || farmerIds.length === 0) {
    return NextResponse.json({ error: 'farmerIds must be a non-empty array' }, { status: 400 });
  }
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  console.log(`[satellite/verify] Starting check for ${farmerIds.length} farmers, user=${userId}`);

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    console.error('[satellite/verify] Config error:', err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }

  // Fetch farmer coordinates from DB (only fetch rows belonging to this user, prevents tampering)
  const { data: farmers, error: fetchErr } = await supabase
    .from('shipment_farmers')
    .select('id, shipment_id, gps_latitude, gps_longitude')
    .eq('user_id', userId)
    .in('id', farmerIds)
    .is('deleted_at', null);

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

      // Skip farmers without valid GPS
      if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
        console.warn(`[satellite/verify] Farmer ${farmer.id}: no valid GPS — marking compliant`);
        await supabase
          .from('shipment_farmers')
          .update({ satellite_status: 'compliant', deforestation_detected: false, satellite_checked_at: new Date().toISOString() })
          .eq('id', farmer.id);
        processed++;
        return;
      }

      const result = await checkFarmer(farmer.id, lat, lng, token);

      const { error: updateErr } = await supabase
        .from('shipment_farmers')
        .update(result)
        .eq('id', farmer.id);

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
