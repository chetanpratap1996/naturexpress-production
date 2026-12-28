// lib/adminAuth.ts — Strict Server-Side Admin Access Control
// Never trusts user_metadata (user-editable in Supabase). Uses server env allowlist or app_metadata.role.

import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { requireAuth } from './apiAuth';

const DEFAULT_ADMIN_EMAILS = ['chetanpratap1996@gmail.com'];

export function getAdminAllowlist(): string[] {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw || !raw.trim()) return DEFAULT_ADMIN_EMAILS;
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  const email = (user.email ?? '').toLowerCase();
  if (email && getAdminAllowlist().includes(email)) return true;

  const appMeta = (user.app_metadata ?? {}) as { role?: string };
  if (appMeta.role === 'admin') return true;

  return false;
}

export async function requireAdmin(
  req: NextRequest | Request
): Promise<{ user: User; supabase: SupabaseClient } | { errorResponse: NextResponse }> {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth;

  if (!isAdminUser(auth.user)) {
    return {
      errorResponse: NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 }),
    };
  }

  return auth;
}

const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com',
  'beykoo.com',
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'throwawaymail.com',
  'trashmail.com',
]);

const PERSONAL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.in',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
]);

const INTERNAL_EMAILS = new Set([
  'chetanpratap1996@gmail.com',
  'chetanpratap1205@gmail.com',
  'chetan.pratap@naturexpress.in',
  'test@natureexpress.com',
  'chetana@chetu.com',
]);

export type LeadEmailType = 'Internal' | 'Disposable' | 'Business' | 'Personal';

export function classifyEmail(email: string | null | undefined): LeadEmailType {
  const lower = (email ?? '').trim().toLowerCase();
  if (!lower || !lower.includes('@')) return 'Personal';
  if (INTERNAL_EMAILS.has(lower)) return 'Internal';
  const domain = lower.split('@')[1];
  if (DISPOSABLE_DOMAINS.has(domain)) return 'Disposable';
  if (PERSONAL_DOMAINS.has(domain)) return 'Personal';
  return 'Business';
}
