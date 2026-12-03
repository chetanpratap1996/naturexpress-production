import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/apiAuth';
import { autoScoreAndDraftShipment } from '@/lib/backgroundAutomation';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const token = authHeader.slice(7);
    const supabase = getSupabaseAdmin();

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: shipmentId } = await params;
    const result = await autoScoreAndDraftShipment(supabase, shipmentId, user.id);

    return NextResponse.json({
      autoDrafted: result.autoDrafted,
      alreadyExists: result.alreadyExists,
      ddsId: result.ddsId,
      referenceNumber: result.referenceNumber,
      score: result.score,
      blocking_issues: result.blockingIssues,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
