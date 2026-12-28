import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';

const ALLOWED_PLANS = new Set(['Free', 'Growth', 'Pro', 'Enterprise']);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin(req);
  if ('errorResponse' in admin) return admin.errorResponse;
  const { supabase, user: adminUser } = admin;
  const { id } = await context.params;

  try {
    const body = await req.json();
    const {
      plan,
      billing_period,
      plan_ends_at,
      deal_note,
    } = body as {
      plan?: string;
      billing_period?: string | null;
      plan_ends_at?: string | null;
      deal_note?: string;
    };

    if (!plan || !ALLOWED_PLANS.has(plan)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    const now = new Date().toISOString();

    const { data: beforeRow } = await supabase
      .from('users')
      .select('id, email, plan, billing_period, plan_ends_at')
      .eq('id', id)
      .maybeSingle();

    if (!beforeRow) {
      return NextResponse.json({ error: 'User profile not found in public.users' }, { status: 404 });
    }

    const endsAt = plan === 'Free' ? null : (plan_ends_at || null);
    const period = plan === 'Free' ? null : (billing_period || (plan === 'Growth' ? 'quarterly' : 'annual'));

    const { error: upErr } = await supabase
      .from('users')
      .update({
        plan,
        billing_period: period,
        plan_started_at: plan === 'Free' ? null : now,
        plan_ends_at: endsAt,
        checks_used_in_period: 0,
        usage_period_start: now,
        updated_at: now,
      })
      .eq('id', id);

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 500 });
    }

    await supabase.from('audit_log').insert({
      user_id: id,
      action: 'ADMIN_PLAN_OVERRIDE',
      table_name: 'users',
      record_id: id,
      old_values: {
        plan: beforeRow.plan,
        billing_period: beforeRow.billing_period,
        plan_ends_at: beforeRow.plan_ends_at,
      },
      new_values: {
        plan,
        billing_period: period,
        plan_ends_at: endsAt,
        deal_note: deal_note || '',
        changed_by: adminUser.email,
      },
    });

    return NextResponse.json({
      success: true,
      plan,
      billing_period: period,
      plan_ends_at: endsAt,
    });
  } catch (err) {
    console.error('[api/admin/users/[id]/plan] Error:', err);
    return NextResponse.json({ error: 'Failed to update user plan' }, { status: 500 });
  }
}
