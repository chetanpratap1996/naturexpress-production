// lib/canonicalPlotRegistry.ts — Privacy-Preserving Canonical Plot Token & Biological Yield Guard

import { createHash } from 'crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface CanonicalPlotClaimResult {
  allowed: boolean;
  canonicalPlotToken: string;
  seasonalCapacityKg: number;
  alreadyClaimedKg: number;
  remainingKg: number;
  requestedKg: number;
  reason?: string;
}

/**
 * Deterministic Canonical Plot Token from WGS 84 centroid (~1.1m precision) + area.
 * Ensures the same physical parcel resolves to one canonical ID across all buyers/exporters.
 */
export function computeCanonicalPlotToken(lat: number, lng: number, areaHa: number, country = 'IN'): string {
  const key = `${country.toUpperCase()}:${lat.toFixed(5)}:${lng.toFixed(5)}:${areaHa.toFixed(2)}`;
  const digest = createHash('sha256').update(key).digest('hex').slice(0, 12).toUpperCase();
  return `PLOT-${country.toUpperCase()}-${digest}`;
}

/**
 * Fetch 180-day cumulative precipitation from Open-Meteo Archive/Forecast (zero-key API)
 * to compute a weather-coupled drought/excess-rain yield multiplier (0.75x - 1.10x).
 */
export async function getWeatherYieldFactor(lat: number, lng: number): Promise<{
  factor: number;
  rainfallMm180d: number | null;
}> {
  try {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date(Date.now() - 180 * 86400000).toISOString().split('T')[0];
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&start_date=${start}&end_date=${end}&daily=precipitation_sum&timezone=UTC`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return { factor: 1.0, rainfallMm180d: null };
    const json = await res.json();
    const sums: number[] = json?.daily?.precipitation_sum ?? [];
    if (!Array.isArray(sums) || sums.length === 0) return { factor: 1.0, rainfallMm180d: null };
    const totalMm = Math.round(sums.reduce((a, b) => a + (Number(b) || 0), 0));
    // Typical tropical agri 180-day baseline ~700-1500mm; severe drought (<300mm) reduces biological yield
    const factor = totalMm < 300 ? 0.75 : totalMm < 500 ? 0.88 : totalMm > 2400 ? 0.92 : 1.05;
    return { factor, rainfallMm180d: totalMm };
  } catch {
    return { factor: 1.0, rainfallMm180d: null };
  }
}

/**
 * Spectral Crop Fingerprinting: validates whether observed Sentinel-2 NDVI/EVI
 * matches the claimed EUDR commodity's biophysical canopy range.
 */
export function verifyCropSpectralSignature(
  commodity: string,
  ndviCurrent?: number | null,
  eviCurrent?: number | null
): { matches: boolean; confidence: 'high' | 'medium' | 'low'; note: string } {
  if (typeof ndviCurrent !== 'number') {
    return { matches: true, confidence: 'low', note: 'Optical NDVI unavailable; spectral crop check skipped.' };
  }
  const c = (commodity || '').toLowerCase();
  if (c.includes('coffee') || c.includes('cocoa') || c.includes('rubber')) {
    const ok = ndviCurrent >= 0.32 && (eviCurrent === null || eviCurrent === undefined || eviCurrent >= 0.20);
    return {
      matches: ok,
      confidence: ok ? 'high' : 'medium',
      note: ok
        ? `Perennial tree-crop canopy signature confirmed (NDVI ${ndviCurrent.toFixed(2)}).`
        : `Low perennial canopy vigor (NDVI ${ndviCurrent.toFixed(2)}) for claimed ${commodity}.`,
    };
  }
  return {
    matches: ndviCurrent >= 0.18,
    confidence: 'medium',
    note: `Vegetation signature (${ndviCurrent.toFixed(2)}) recorded for ${commodity}.`,
  };
}

/**
 * Physics-based biological yield ceiling coupled to Sentinel-2 NDVI vigor & rainfall.
 */
export function computeDynamicYieldCeilingKg(
  areaHa: number,
  commodity: string,
  ndviCurrent?: number | null,
  weatherFactor = 1.0
): number {
  const basePerHa: Record<string, number> = {
    coffee: 2800,
    rubber: 3200,
    cocoa: 2000,
    soya: 4000,
    wood: 12000,
  };
  const norm = (commodity || 'coffee').toLowerCase();
  const base = Object.entries(basePerHa).find(([k]) => norm.includes(k))?.[1] ?? 3000;

  const vigorMultiplier =
    typeof ndviCurrent === 'number'
      ? Math.max(0.55, Math.min(1.15, 0.55 + ndviCurrent * 0.85))
      : 1.0;

  return Math.round(Math.max(0.1, areaHa) * base * vigorMultiplier * weatherFactor);
}

export async function claimCanonicalPlotAllocation(
  supabase: SupabaseClient,
  params: {
    userId: string;
    lat: number;
    lng: number;
    areaHa: number;
    commodity: string;
    requestedKg: number;
    harvestSeason?: string;
    ndviCurrent?: number | null;
  }
): Promise<CanonicalPlotClaimResult> {
  const season = params.harvestSeason || `${new Date().getFullYear()}`;
  const token = computeCanonicalPlotToken(params.lat, params.lng, params.areaHa);
  const weather = await getWeatherYieldFactor(params.lat, params.lng);
  const dynamicCap = computeDynamicYieldCeilingKg(params.areaHa, params.commodity, params.ndviCurrent, weather.factor);

  const { data: existing } = await supabase
    .from('canonical_plots')
    .select('id, seasonal_capacity_kg, claimed_kg, status')
    .eq('canonical_token', token)
    .eq('harvest_season', season)
    .maybeSingle();

  if (!existing) {
    if (params.requestedKg > dynamicCap) {
      return {
        allowed: false,
        canonicalPlotToken: token,
        seasonalCapacityKg: dynamicCap,
        alreadyClaimedKg: 0,
        remainingKg: dynamicCap,
        requestedKg: params.requestedKg,
        reason: `Requested ${params.requestedKg} kg exceeds biological yield ceiling (${dynamicCap} kg) for ${params.areaHa.toFixed(2)} ha.`,
      };
    }

    await supabase.from('canonical_plots').insert({
      canonical_token: token,
      owner_user_id: params.userId,
      harvest_season: season,
      commodity: params.commodity,
      gps_latitude: params.lat,
      gps_longitude: params.lng,
      area_ha: params.areaHa,
      seasonal_capacity_kg: dynamicCap,
      claimed_kg: params.requestedKg,
      status: 'verified',
    });

    return {
      allowed: true,
      canonicalPlotToken: token,
      seasonalCapacityKg: dynamicCap,
      alreadyClaimedKg: params.requestedKg,
      remainingKg: dynamicCap - params.requestedKg,
      requestedKg: params.requestedKg,
    };
  }

  if (existing.status === 'quarantined') {
    return {
      allowed: false,
      canonicalPlotToken: token,
      seasonalCapacityKg: Number(existing.seasonal_capacity_kg),
      alreadyClaimedKg: Number(existing.claimed_kg),
      remainingKg: 0,
      requestedKg: params.requestedKg,
      reason: 'Plot is quarantined by Orbital Watchtower.',
    };
  }

  const cap = Number(existing.seasonal_capacity_kg);
  const claimed = Number(existing.claimed_kg);
  const remaining = Math.max(0, cap - claimed);

  if (params.requestedKg > remaining) {
    return {
      allowed: false,
      canonicalPlotToken: token,
      seasonalCapacityKg: cap,
      alreadyClaimedKg: claimed,
      remainingKg: remaining,
      requestedKg: params.requestedKg,
      reason: `Double-selling blocked: only ${remaining.toLocaleString()} kg remaining out of ${cap.toLocaleString()} kg for ${season}.`,
    };
  }

  await supabase
    .from('canonical_plots')
    .update({ claimed_kg: claimed + params.requestedKg, updated_at: new Date().toISOString() })
    .eq('id', existing.id);

  return {
    allowed: true,
    canonicalPlotToken: token,
    seasonalCapacityKg: cap,
    alreadyClaimedKg: claimed + params.requestedKg,
    remainingKg: remaining - params.requestedKg,
    requestedKg: params.requestedKg,
  };
}
