/**
 * lib/farmerInviteToken.ts
 * Stateless HMAC-SHA256 signed invite tokens for 1-tap public farmer Voice + GPS intake.
 * No database migration required; fails closed if secret is unavailable, expired, or tampered.
 */

import { createHmac, timingSafeEqual } from 'crypto';

export interface FarmerInvitePayload {
  shipmentId: string;
  userId: string;
  shipmentName?: string;
  productType?: string;
  exp: number; // Unix timestamp in seconds
}

const DEFAULT_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

function resolveSigningSecret(override?: string): string {
  const secret = (
    override ??
    process.env.FARMER_INVITE_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    ''
  ).trim();
  if (!secret) {
    throw new Error('Missing signing secret (set FARMER_INVITE_SECRET or SUPABASE_SERVICE_ROLE_KEY).');
  }
  return secret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function createFarmerInviteToken(
  input: Omit<FarmerInvitePayload, 'exp'> & { ttlSeconds?: number },
  secretOverride?: string
): string {
  const secret = resolveSigningSecret(secretOverride);
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = Math.max(60, Math.min(input.ttlSeconds ?? DEFAULT_TTL_SECONDS, 90 * 24 * 60 * 60));

  const payload: FarmerInvitePayload = {
    shipmentId: String(input.shipmentId).trim(),
    userId: String(input.userId).trim(),
    shipmentName: input.shipmentName ? String(input.shipmentName).slice(0, 80) : undefined,
    productType: input.productType ? String(input.productType).slice(0, 60) : undefined,
    exp: nowSec + ttl,
  };

  if (!payload.shipmentId || !payload.userId) {
    throw new Error('shipmentId and userId are required to create a farmer invite token.');
  }

  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = createHmac('sha256', secret).update(encoded, 'utf8').digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyFarmerInviteToken(
  token: string | null | undefined,
  secretOverride?: string
): { valid: true; payload: FarmerInvitePayload } | { valid: false; reason: string } {
  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'Missing invite token' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'Malformed invite token' };
  }

  let secret: string;
  try {
    secret = resolveSigningSecret(secretOverride);
  } catch {
    return { valid: false, reason: 'Server signing secret is not configured' };
  }

  const [encoded, receivedSig] = parts;
  const expectedSig = createHmac('sha256', secret).update(encoded, 'utf8').digest('base64url');

  const a = Buffer.from(receivedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, reason: 'Invalid invite token signature' };
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as FarmerInvitePayload;
    if (!parsed?.shipmentId || !parsed?.userId || typeof parsed.exp !== 'number') {
      return { valid: false, reason: 'Incomplete invite token payload' };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp < nowSec) {
      return { valid: false, reason: 'Invite link has expired — ask exporter for a fresh link' };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'Corrupted invite token payload' };
  }
}
