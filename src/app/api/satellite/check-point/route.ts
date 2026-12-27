import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { getSatelliteAuth, verifySinglePlot } from '@/lib/satelliteVerifyCore';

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

    const satAuth = await getSatelliteAuth();
    const result = await verifySinglePlot(lat, lng, satAuth.token);

    return NextResponse.json({
      ...result,
      authProvider: satAuth.provider,
      authError: satAuth.error ?? null,
      sentinelAvailable:
        satAuth.token !== null &&
        result.satellite_provider !== 'unavailable' &&
        result.satellite_provider !== 'unconfigured',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Satellite check failed' },
      { status: 500 }
    );
  }
}
