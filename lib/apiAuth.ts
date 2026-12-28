import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

/**
 * Creates a Supabase admin client using the service role key.
 * Always pair with `requireAuth` for user-initiated API routes.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.includes('YOUR_')) {
    throw new Error('Supabase server configuration is missing');
  }
  return createClient(url, key);
}

/**
 * Verifies the Bearer JWT from the Authorization header via Supabase Auth.
 * Returns `{ user, supabase }` or a 401 NextResponse.
 */
export async function requireAuth(
  req: NextRequest | Request
): Promise<{ user: User; supabase: SupabaseClient } | { errorResponse: NextResponse }> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const supabase = getSupabaseAdmin();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  return { user, supabase };
}

/**
 * Constant-time-safe cron secret check that fails closed if CRON_SECRET is unset.
 */
export function isValidCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = req.headers.get('authorization');
  if (!authHeader) return false;
  const expected = Buffer.from(`Bearer ${secret}`, 'utf-8');
  const received = Buffer.from(authHeader, 'utf-8');
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}
