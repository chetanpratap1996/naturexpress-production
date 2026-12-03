import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { runOrbitalWatchtowerSweep } from '@/lib/orbitalWatchtower';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json().catch(() => ({}))) as { staleHours?: number; limit?: number };
    const result = await runOrbitalWatchtowerSweep(supabase, {
      userId: user.id,
      staleHours: body.staleHours ?? 0,
      limit: body.limit ?? 30,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('[api/watchtower/sweep] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Watchtower sweep failed' },
      { status: 500 }
    );
  }
}
