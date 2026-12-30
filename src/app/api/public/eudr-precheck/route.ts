// src/app/api/public/eudr-precheck/route.ts
// Public, unauthenticated, rate-limited Dec 31, 2020 forest-cover & WDPA screening endpoint
// Strictly capped at 5 plots per request for eudr.naturexpress.in/check.

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from '@/lib/rateLimit';
import {
  checkProtectedAreaOverlap,
  checkProtectedAreaOverlapPostgis,
  getSatelliteAuth,
  verifySinglePlot,
} from '@/lib/satelliteVerifyCore';
import type { SatelliteScreenResult } from '@/lib/eudrPreCheckEngine';
import type { EUDRGeometry } from '@/lib/geojsonUtils';

export const dynamic = 'force-dynamic';
export const maxDuration = 45;

const MAX_PUBLIC_PLOTS = 5;

interface CheckPlotInput {
  id?: string;
  lat?: number;
  lng?: number;
  geometry?: EUDRGeometry | null;
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`public-precheck:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit reached for free checks. Please try again in ${limit.retryAfterSec}s.`,
          retryAfterSec: limit.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSec) },
        }
      );
    }

    const body = (await req.json()) as { plots?: CheckPlotInput[] };
    const plots = Array.isArray(body?.plots) ? body.plots : [];
    if (plots.length === 0) {
      return NextResponse.json({ error: 'Provide 1 to 5 plots to screen.' }, { status: 400 });
    }
    if (plots.length > MAX_PUBLIC_PLOTS) {
      return NextResponse.json(
        { error: `Free pre-check supports up to ${MAX_PUBLIC_PLOTS} plots per run.` },
        { status: 400 }
      );
    }

    const validPlots = plots.filter(
      (p) =>
        typeof p.lat === 'number' &&
        typeof p.lng === 'number' &&
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng) &&
        p.lat >= -90 &&
        p.lat <= 90 &&
        p.lng >= -180 &&
        p.lng <= 180
    );

    if (validPlots.length === 0) {
      return NextResponse.json({ error: 'No valid WGS 84 coordinates provided.' }, { status: 400 });
    }

    // Attempt Sentinel/CDSE auth once for the batch (gracefully returns null when unconfigured)
    let satToken: string | null = null;
    try {
      const satAuth = await getSatelliteAuth();
      satToken = satAuth.token;
    } catch {
      satToken = null;
    }

    // Optional read-only Supabase client to query real 1,297-row PostGIS WDPA table
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const wdpaClient = sbUrl && sbKey ? createClient(sbUrl, sbKey) : undefined;

    const results: Array<{ id: string; satellite: SatelliteScreenResult }> = await Promise.all(
      validPlots.map(async (p, idx) => {
        const lat = Number(p.lat);
        const lng = Number(p.lng);
        const id = p.id || `plot-${idx}`;
        const wdpa = wdpaClient
          ? await checkProtectedAreaOverlapPostgis(wdpaClient, lat, lng)
          : checkProtectedAreaOverlap(lat, lng);

        if (wdpa.flagged) {
          return {
            id,
            satellite: {
              status: 'protected_area',
              provider: 'wdpa-local',
              jrc2020RiskCategory: 'deforestation_alert',
              protectedAreaFlagged: true,
              protectedAreaName: wdpa.zoneName,
              protectedAreaSeverity: wdpa.severity,
              summary: `Overlaps ${wdpa.zoneName}. EUDR Article 3(b) flags production inside protected biosphere zones.`,
            } satisfies SatelliteScreenResult,
          };
        }

        if (satToken) {
          try {
            const live = await verifySinglePlot(lat, lng, satToken, p.geometry ?? null);
            const ev = live.satellite_evidence;
            const liveSucceeded =
              live.satellite_provider !== 'unavailable' &&
              live.satellite_provider !== 'unconfigured' &&
              live.satellite_status !== 'failed';

            if (liveSucceeded) {
              const isAlert =
                live.deforestation_detected ||
                ev?.jrc2020RiskCategory === 'deforestation_alert';
              return {
                id,
                satellite: {
                  status: isAlert ? 'alert' : 'clear',
                  provider: 'sentinel-live',
                  jrc2020RiskCategory: ev?.jrc2020RiskCategory,
                  ndvi2020: ev?.ndvi2020 ?? live.ndvi_2020 ?? null,
                  ndviCurrent: ev?.ndviCurrent ?? live.ndvi_current ?? null,
                  protectedAreaFlagged: Boolean(ev?.protectedAreaOverlap?.flagged),
                  protectedAreaName: ev?.protectedAreaOverlap?.zoneName,
                  protectedAreaSeverity: ev?.protectedAreaOverlap?.severity ?? 'none',
                  summary:
                    ev?.summary ||
                    (isAlert
                      ? 'Potential post-Dec 2020 canopy decline detected via Sentinel imagery.'
                      : 'No post-Dec 2020 deforestation alert detected via Sentinel imagery.'),
                  baselineWindow: ev?.baselineWindow,
                  currentWindow: ev?.currentWindow,
                  visualBaselineUrl: ev?.visualLinks?.baseline2020Url,
                  visualCurrentUrl: ev?.visualLinks?.currentUrl,
                } satisfies SatelliteScreenResult,
              };
            }
          } catch {
            // Fall through honestly to WDPA-only result
          }
        }

        // Honest fallback: WDPA check passed, live Sentinel-2 pass not active in this request
        return {
          id,
          satellite: {
            status: 'pending',
            provider: satToken ? 'wdpa-local' : 'unconfigured',
            protectedAreaFlagged: false,
            protectedAreaSeverity: 'none',
            summary:
              'WDPA protected reserve screen clear. Create a free account for full Sentinel-2 + Sentinel-1 SAR Dec 2020 canopy verification.',
          } satisfies SatelliteScreenResult,
        };
      })
    );

    return NextResponse.json({
      checkedAt: new Date().toISOString(),
      sentinelLiveActive: satToken !== null,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Pre-check screening failed.' },
      { status: 500 }
    );
  }
}
