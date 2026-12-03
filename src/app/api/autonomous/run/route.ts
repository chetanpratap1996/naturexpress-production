import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { runZeroTouchPipeline } from '@/lib/autonomousOrchestrator';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { shipmentId, autoSubmitTraces = false, targetNetMassKg } = (await req.json()) as {
      shipmentId?: string;
      autoSubmitTraces?: boolean;
      targetNetMassKg?: number;
    };

    if (!shipmentId) {
      return NextResponse.json({ error: 'shipmentId is required' }, { status: 400 });
    }

    const result = await runZeroTouchPipeline(supabase, {
      shipmentId,
      userId: user.id,
      autoSubmitTraces,
      targetNetMassKg,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error('[api/autonomous/run] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Autonomous pipeline failed' },
      { status: 500 }
    );
  }
}
