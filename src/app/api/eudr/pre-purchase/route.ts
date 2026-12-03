import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { getSentinelToken, verifySinglePlot } from '@/lib/satelliteVerifyCore';
import { runPortBlockSimulation } from '@/lib/eudrVerificationEngine';
import { detectDuplicatePlots, type EUDRGeometry } from '@/lib/geojsonUtils';
import { getEffectivePlanAndUsage, incrementSatelliteChecksUsed } from '@/lib/planQuota';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

interface PrePurchasePlotInput {
  id?: string;
  farmer_name: string;
  gps_latitude: number;
  gps_longitude: number;
  land_area_hectares: number;
  geometry_geojson?: EUDRGeometry | null;
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { hsCode, netMassKg, plots, legalityDocsCount = 0 } = (await req.json()) as {
      hsCode?: string;
      netMassKg?: number;
      plots?: PrePurchasePlotInput[];
      legalityDocsCount?: number;
    };

    if (!Array.isArray(plots) || plots.length === 0) {
      return NextResponse.json({ error: 'At least one plot is required' }, { status: 400 });
    }

    const usage = await getEffectivePlanAndUsage(auth.supabase, auth.user.id);
    const maxBatch = usage.effectivePlan === 'Free' ? 5 : 50;
    if (plots.length > maxBatch) {
      return NextResponse.json(
        {
          error:
            usage.effectivePlan === 'Free'
              ? 'Free 5-Plot Check supports up to 5 plots. Upgrade to Growth or Pro to screen up to 50 plots per batch.'
              : 'Pre-purchase screener supports up to 50 plots per batch',
          quotaExceeded: usage.effectivePlan === 'Free',
        },
        { status: usage.effectivePlan === 'Free' ? 402 : 400 }
      );
    }

    if (usage.checksUsedInPeriod + plots.length > usage.limits.max_satellite_checks) {
      return NextResponse.json(
        {
          error: `Satellite check quota reached (${usage.checksUsedInPeriod}/${usage.limits.max_satellite_checks} on ${usage.effectivePlan} plan). Upgrade to continue.`,
          quotaExceeded: true,
        },
        { status: 402 }
      );
    }

    const token = await getSentinelToken();
    const verifiedPlots = [];

    const BATCH = 5;
    for (let i = 0; i < plots.length; i += BATCH) {
      const slice = plots.slice(i, i + BATCH);
      const results = await Promise.all(
        slice.map(async (p, idx) => {
          const sat = await verifySinglePlot(
            Number(p.gps_latitude),
            Number(p.gps_longitude),
            token,
            p.geometry_geojson
          );
          return {
            id: p.id || `pre-${i + idx}`,
            farmer_name: p.farmer_name || `Plot #${i + idx + 1}`,
            gps_latitude: Number(p.gps_latitude),
            gps_longitude: Number(p.gps_longitude),
            land_area_hectares: Number(p.land_area_hectares || 0),
            geometry_geojson: p.geometry_geojson ?? null,
            satellite_status: sat.satellite_status,
            deforestation_detected: sat.deforestation_detected,
            ndvi_2020: sat.ndvi_2020,
            ndvi_current: sat.ndvi_current,
            satellite_evidence: sat.satellite_evidence,
          };
        })
      );
      verifiedPlots.push(...results);
    }

    const duplicates = detectDuplicatePlots(verifiedPlots);
    const falsePositivesMitigatedCount = verifiedPlots.filter(
      (p) => p.satellite_evidence?.falsePositiveMitigated
    ).length;
    const report = runPortBlockSimulation({
      originCountry: 'IN',
      hsCode: hsCode || '0901.11',
      netMassKg: Number(netMassKg || 0),
      plots: verifiedPlots,
      legalityDocsCount: Number(legalityDocsCount || 0),
    });

    await incrementSatelliteChecksUsed(auth.supabase, auth.user.id, verifiedPlots.length);

    return NextResponse.json({
      report,
      duplicates,
      verifiedPlots,
      falsePositivesMitigatedCount,
      sentinelAvailable: token !== null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Pre-purchase screening failed' },
      { status: 500 }
    );
  }
}
