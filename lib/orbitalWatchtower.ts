// lib/orbitalWatchtower.ts — 24/7 Continuous Pre-Harvest Orbital Change & Quarantine Engine

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSARBackscatterStats, getSentinelToken, verifySinglePlot } from './satelliteVerifyCore';
import { analyzeAndScoreShipment } from './shipmentScorer';

export interface WatchtowerAlert {
  farmerId: string;
  shipmentId: string | null;
  farmerName: string;
  lat: number;
  lng: number;
  alertType: 'canopy_disturbance' | 'wdpa_encroachment' | 'sar_biomass_drop' | 'thermal_fire_500m' | 'buffer_zone_clearing';
  severity: 'critical' | 'warning';
  detail: string;
  quarantined: boolean;
  detectedAt: string;
}

/**
 * Check NASA FIRMS VIIRS active fire/thermal anomalies within ~500m (±0.0045°) buffer ring.
 */
async function checkThermalFire500m(lat: number, lng: number): Promise<boolean> {
  const firmsKey = process.env.NASA_FIRMS_API_KEY;
  if (!firmsKey) return false;
  try {
    const area = `${(lng - 0.0045).toFixed(4)},${(lat - 0.0045).toFixed(4)},${(lng + 0.0045).toFixed(4)},${(lat + 0.0045).toFixed(4)}`;
    const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${firmsKey}/VIIRS_SNPP_NRT/${area}/7`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return false;
    const csv = await res.text();
    const lines = csv.trim().split('\n');
    return lines.length > 1; // Header + >= 1 thermal hotspot
  } catch {
    return false;
  }
}

export interface WatchtowerSweepResult {
  scannedPlots: number;
  quarantinedPlots: number;
  alerts: WatchtowerAlert[];
  sentinelAvailable: boolean;
  sweptAt: string;
}

export async function runOrbitalWatchtowerSweep(
  supabase: SupabaseClient,
  params: { userId?: string; staleHours?: number; limit?: number } = {}
): Promise<WatchtowerSweepResult> {
  const { userId, staleHours = 168, limit = 50 } = params;
  const cutoffIso = new Date(Date.now() - staleHours * 3600 * 1000).toISOString();

  let query = supabase
    .from('shipment_farmers')
    .select('id, user_id, shipment_id, farmer_name, gps_latitude, gps_longitude, geometry_geojson, satellite_status, satellite_checked_at')
    .eq('satellite_status', 'compliant')
    .is('deleted_at', null)
    .or(`satellite_checked_at.is.null,satellite_checked_at.lt.${cutoffIso}`)
    .limit(limit);

  if (userId) {
    query = query.eq('user_id', userId);
  }

  const { data: plots } = await query;
  const targetPlots = plots ?? [];
  const token = await getSentinelToken();
  const alerts: WatchtowerAlert[] = [];
  let quarantinedPlots = 0;
  const affectedShipments = new Map<string, string>(); // shipmentId -> userId

  for (const p of targetPlots) {
    const lat = Number(p.gps_latitude);
    const lng = Number(p.gps_longitude);
    if (!lat || !lng || isNaN(lat) || isNaN(lng)) continue;

    const [check, fire500m] = await Promise.all([
      verifySinglePlot(
        lat,
        lng,
        token,
        p.geometry_geojson as { type: string; coordinates: unknown } | null
      ),
      checkThermalFire500m(lat, lng),
    ]);

    // 500m buffer ring SAR biomass check if plot itself looks clean
    let bufferClearing = false;
    if (token && !fire500m && check.satellite_status === 'compliant') {
      const today = new Date().toISOString().split('T')[0];
      const ninetyAgo = new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0];
      const bufferGeo = {
        type: 'Polygon',
        coordinates: [[
          [lng - 0.0045, lat - 0.0045],
          [lng + 0.0045, lat - 0.0045],
          [lng + 0.0045, lat + 0.0045],
          [lng - 0.0045, lat + 0.0045],
          [lng - 0.0045, lat - 0.0045],
        ]],
      };
      const [sarBuf2020, sarBufCur] = await Promise.all([
        getSARBackscatterStats(lat, lng, '2020-10-01', '2020-12-31', token, bufferGeo),
        getSARBackscatterStats(lat, lng, ninetyAgo, today, token, bufferGeo),
      ]);
      if (sarBuf2020 !== null && sarBufCur !== null && sarBufCur - sarBuf2020 < -2.5) {
        bufferClearing = true;
      }
    }

    if (check.satellite_status === 'risk' || check.deforestation_detected || fire500m || bufferClearing) {
      quarantinedPlots++;
      if (p.shipment_id && p.user_id) {
        affectedShipments.set(String(p.shipment_id), String(p.user_id));
      }
      await supabase
        .from('shipment_farmers')
        .update({
          satellite_status: 'risk',
          deforestation_detected: true,
          satellite_checked_at: check.satellite_checked_at,
          satellite_evidence: check.satellite_evidence ?? null,
        })
        .eq('id', p.id);

      const alertType: WatchtowerAlert['alertType'] = fire500m
        ? 'thermal_fire_500m'
        : bufferClearing
        ? 'buffer_zone_clearing'
        : check.satellite_evidence?.protectedAreaOverlap.flagged
        ? 'wdpa_encroachment'
        : check.satellite_evidence?.radarCloudPenetrationUsed
        ? 'sar_biomass_drop'
        : 'canopy_disturbance';

      const alert: WatchtowerAlert = {
        farmerId: String(p.id),
        shipmentId: p.shipment_id ? String(p.shipment_id) : null,
        farmerName: String(p.farmer_name || 'Plot'),
        lat,
        lng,
        alertType,
        severity: 'critical',
        detail: fire500m
          ? 'NASA VIIRS thermal fire hotspot detected within 500m buffer ring.'
          : bufferClearing
          ? 'Sentinel-1 SAR detected >2.5 dB biomass drop in 500m buffer ring.'
          : check.satellite_evidence?.summary || 'Post-2020 canopy/biomass disturbance detected during orbital sweep.',
        quarantined: true,
        detectedAt: check.satellite_checked_at,
      };
      alerts.push(alert);

      try {
        await supabase.from('watchtower_alerts').insert({
          user_id: p.user_id,
          shipment_id: p.shipment_id || null,
          farmer_id: p.id,
          alert_type: alert.alertType,
          severity: alert.severity,
          detail: alert.detail,
          quarantined: true,
        });
      } catch {
        // Non-fatal if watchtower_alerts migration is not yet applied
      }
    } else if (check.satellite_status === 'compliant') {
      await supabase
        .from('shipment_farmers')
        .update({
          satellite_checked_at: check.satellite_checked_at,
          satellite_evidence: check.satellite_evidence ?? null,
        })
        .eq('id', p.id);
    }
  }

  // Re-score any shipments impacted by quarantined plots so dashboard risk stays accurate
  if (affectedShipments.size > 0) {
    await Promise.allSettled(
      Array.from(affectedShipments.entries()).map(([sid, uid]) =>
        analyzeAndScoreShipment(sid, uid)
      )
    );
  }

  return {
    scannedPlots: targetPlots.length,
    quarantinedPlots,
    alerts,
    sentinelAvailable: token !== null,
    sweptAt: new Date().toISOString(),
  };
}
