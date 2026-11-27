import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Runs every 15 minutes via Vercel Cron
// Picks up any shipment_farmers rows still in 'pending' status
// older than 5 minutes and triggers satellite verification for them.
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.includes('YOUR_')) {
    throw new Error('Supabase configuration missing or invalid. Please set SUPABASE_SERVICE_ROLE_KEY in .env.local');
  }
  return createClient(url, key);
}

export async function GET(request: Request) {
  // Verify this is called by Vercel Cron (not random traffic)
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  console.log('[cron/satellite-verify] Starting sweep for pending farmers...');

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    console.error('[cron/satellite-verify] Config error:', err);
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }

  // Find all farmers stuck in 'pending' for more than 5 minutes
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

  const { data: pendingFarmers, error: fetchErr } = await supabase
    .from('shipment_farmers')
    .select('id, user_id, gps_latitude, gps_longitude')
    .eq('satellite_status', 'pending')
    .lt('created_at', fiveMinutesAgo)
    .is('deleted_at', null)
    .limit(200); // Safety cap — process max 200 per cron run

  if (fetchErr) {
    console.error('[cron/satellite-verify] Fetch error:', fetchErr);
    return NextResponse.json({ success: false, error: fetchErr.message }, { status: 500 });
  }

  if (!pendingFarmers || pendingFarmers.length === 0) {
    console.log('[cron/satellite-verify] No pending farmers found.');
    return NextResponse.json({ success: true, processed: 0, message: 'No pending farmers to process' });
  }

  console.log(`[cron/satellite-verify] Found ${pendingFarmers.length} pending farmers`);

  // Group by user_id so we can call the verify API per user
  const byUser = pendingFarmers.reduce<Record<string, string[]>>((acc, f) => {
    if (!acc[f.user_id]) acc[f.user_id] = [];
    acc[f.user_id].push(f.id);
    return acc;
  }, {});

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://naturexpress.in';
  let totalProcessed = 0;
  const errors: string[] = [];

  for (const [userId, farmerIds] of Object.entries(byUser)) {
    try {
      const res = await fetch(`${baseUrl}/api/satellite/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.CRON_SECRET}`,
        },
        body: JSON.stringify({ farmerIds, userId }),
        signal: AbortSignal.timeout(270_000), // 4.5 min — leave buffer before maxDuration
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`[cron/satellite-verify] verify failed for user ${userId}:`, errText);
        errors.push(`user:${userId}`);
      } else {
        const result = await res.json();
        totalProcessed += result.processed ?? 0;
        console.log(`[cron/satellite-verify] User ${userId}: ${result.processed} processed`);
      }
    } catch (err) {
      console.error(`[cron/satellite-verify] Error for user ${userId}:`, err);
      errors.push(`user:${userId}`);
    }
  }

  console.log(`[cron/satellite-verify] Complete: ${totalProcessed} farmers processed, ${errors.length} errors`);

  return NextResponse.json({
    success: true,
    processed: totalProcessed,
    totalFound: pendingFarmers.length,
    errors: errors.length > 0 ? errors : undefined,
  });
}
