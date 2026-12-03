import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { getSentinelToken, verifySinglePlot } from '@/lib/satelliteVerifyCore';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;

    const { lat, lng } = (await req.json()) as { lat?: number; lng?: number };
    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json({ error: 'Valid numeric lat and lng are required' }, { status: 400 });
    }

    const token = await getSentinelToken();
    const result = await verifySinglePlot(lat, lng, token);

    return NextResponse.json({
      ...result,
      sentinelAvailable: token !== null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Satellite check failed' },
      { status: 500 }
    );
  }
}
