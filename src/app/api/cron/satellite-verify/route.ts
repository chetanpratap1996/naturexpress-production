import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isValidCronRequest } from '@/lib/apiAuth';
import { verifyFarmersBatch } from '@/lib/satelliteVerifyCore';
import { runOrbitalWatchtowerSweep } from '@/lib/orbitalWatchtower';
import { autoHealFarmerIds, autoScoreAndDraftForFarmers } from '@/lib/backgroundAutomation';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: pendingFarmers, error: fetchErr } = await supabase
    .from('shipment_farmers')
    .select('id, user_id')
    .eq('satellite_status', 'pending')
    .lt('created_at', fiveMinutesAgo)
    .is('deleted_at', null)
    .limit(200);

  if (fetchErr) {
    return NextResponse.json({ success: false, error: fetchErr.message }, { status: 500 });
  }

  if (!pendingFarmers || pendingFarmers.length === 0) {
    return NextResponse.json({ success: true, processed: 0, message: 'No pending farmers to process' });
  }

  const byUser = pendingFarmers.reduce<Record<string, string[]>>((acc, f) => {
    if (!acc[f.user_id]) acc[f.user_id] = [];
    acc[f.user_id].push(f.id);
    return acc;
  }, {});

  let totalProcessed = 0;
  let totalShipmentsUpdated = 0;
  let totalAutoDrafted = 0;
  const errors: string[] = [];

  for (const [userId, farmerIds] of Object.entries(byUser)) {
    try {
      await autoHealFarmerIds(supabase, farmerIds, userId);
      const res = await verifyFarmersBatch(supabase, userId, farmerIds);
      totalProcessed += res.processed;
      if (res.errors.length > 0) errors.push(`user:${userId}`);

      const auto = await autoScoreAndDraftForFarmers(supabase, userId, farmerIds);
      totalShipmentsUpdated += auto.shipmentsUpdated;
      totalAutoDrafted += auto.autoDraftedDds;
    } catch {
      errors.push(`user:${userId}`);
    }
  }

  const watchtower = await runOrbitalWatchtowerSweep(supabase, { staleHours: 168, limit: 50 });

  return NextResponse.json({
    success: true,
    processed: totalProcessed,
    shipmentsUpdated: totalShipmentsUpdated,
    autoDraftedDds: totalAutoDrafted,
    totalPending: pendingFarmers.length,
    watchtower,
    errors: errors.length > 0 ? errors : undefined,
  });
}
