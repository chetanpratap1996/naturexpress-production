import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isValidCronRequest } from '@/lib/apiAuth';
import { verifyFarmersBatch } from '@/lib/satelliteVerifyCore';
import { autoHealFarmerIds, autoScoreAndDraftForFarmers } from '@/lib/backgroundAutomation';
import { getEffectivePlanAndUsage, incrementSatelliteChecksUsed } from '@/lib/planQuota';
import { checkRateLimit } from '@/lib/rateLimit';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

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
  const isCron = isValidCronRequest(request);

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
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
    const rl = checkRateLimit(`sat-verify:${userId}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many satellite verification requests. Please retry shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }
  }

  const { farmerIds } = body;
  if (!Array.isArray(farmerIds) || farmerIds.length === 0) {
    return NextResponse.json({ error: 'farmerIds must be a non-empty array' }, { status: 400 });
  }
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 });
  }

  try {
    const usage = await getEffectivePlanAndUsage(supabase, userId);
    if (usage.checksUsedInPeriod >= usage.limits.max_satellite_checks) {
      return NextResponse.json(
        {
          error: `Satellite check quota reached (${usage.checksUsedInPeriod}/${usage.limits.max_satellite_checks} on ${usage.effectivePlan} plan). Upgrade to run more checks.`,
          quotaExceeded: true,
        },
        { status: 402 }
      );
    }

    await autoHealFarmerIds(supabase, farmerIds, userId);
    const result = await verifyFarmersBatch(supabase, userId, farmerIds);
    if (result.liveChecked > 0) {
      await incrementSatelliteChecksUsed(supabase, userId, result.liveChecked);
    }
    if (result.errors.length > 0 && result.processed === 0) {
      return NextResponse.json(
        { error: 'Failed to update satellite statuses.', details: result.errors },
        { status: 500 }
      );
    }

    const automation = await autoScoreAndDraftForFarmers(supabase, userId, farmerIds);

    return NextResponse.json({
      processed: result.processed,
      total: result.total,
      liveChecked: result.liveChecked,
      cachedSkipped: result.cachedSkipped,
      shipmentsUpdated: automation.shipmentsUpdated,
      autoDraftedDds: automation.autoDraftedDds,
      errors: result.errors.length > 0 ? result.errors : undefined,
      sentinelAvailable: result.sentinelAvailable,
      warning: !result.sentinelAvailable
        ? 'Sentinel Hub OAuth timed out or is unreachable from this network. Plots could not be verified against live Sentinel-2 imagery.'
        : undefined,
      message: `Checked ${result.processed} of ${result.total} farmers`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Satellite verification failed' },
      { status: 500 }
    );
  }
}
