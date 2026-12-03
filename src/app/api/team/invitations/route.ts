import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendTeamInvitationEmail } from '@/lib/serverEmail';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase admin credentials not configured');
  return createClient(url, key);
}

async function authenticate(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  const supabase = getSupabaseAdmin();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  return { user, supabase };
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await ctx.supabase
      .from('invitations')
      .select('id,email,role,status,created_at,expires_at')
      .eq('invited_by', ctx.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      // If table does not exist yet in Supabase, return empty list cleanly instead of crashing UI
      if (error.code === '42P01' || error.message?.includes('does not exist')) {
        return NextResponse.json({ invitations: [], tableMissing: true });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invitations: data ?? [] });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { email, role } = (await req.json()) as { email?: string; role?: string };
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }
    const allowedRoles = ['member', 'admin', 'viewer'] as const;
    const normalizedRole = role ? String(role).toLowerCase() : 'member';
    if (!allowedRoles.includes(normalizedRole as (typeof allowedRoles)[number])) {
      return NextResponse.json({ error: 'Invalid role (must be member, admin, or viewer)' }, { status: 400 });
    }

    const { data: userRow } = await ctx.supabase
      .from('users')
      .select('plan, company_name')
      .eq('id', ctx.user.id)
      .single();

    if (!userRow || userRow.plan === 'Free') {
      return NextResponse.json({ error: 'Team invitations require Pro plan or above' }, { status: 403 });
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await ctx.supabase
      .from('invitations')
      .insert({
        invited_by: ctx.user.id,
        email: email.trim().toLowerCase(),
        role: normalizedRole,
        status: 'pending',
        expires_at: expiresAt,
      })
      .select('id,email,role,status,created_at,expires_at')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let emailSent = false;
    try {
      const mailRes = await sendTeamInvitationEmail({
        to: email.trim().toLowerCase(),
        inviterCompany: userRow.company_name || 'Your team on NatureXpress EUDR',
        role: role || 'member',
      });
      emailSent = Boolean(mailRes.success && !mailRes.simulated);
    } catch (mailErr) {
      console.warn('[team/invitations] Email delivery warning:', mailErr);
    }

    return NextResponse.json({ invitation: data, emailSent });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await authenticate(req);
    if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id, status } = (await req.json()) as { id?: string; status?: string };
    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 });
    }
    const allowedStatuses = ['pending', 'accepted', 'revoked'] as const;
    if (!allowedStatuses.includes(status as (typeof allowedStatuses)[number])) {
      return NextResponse.json({ error: 'Invalid status (must be pending, accepted, or revoked)' }, { status: 400 });
    }

    const { error } = await ctx.supabase
      .from('invitations')
      .update({ status })
      .eq('id', id)
      .eq('invited_by', ctx.user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
