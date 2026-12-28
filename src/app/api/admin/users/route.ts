import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, classifyEmail } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('errorResponse' in admin) return admin.errorResponse;
  const { supabase } = admin;

  try {
    const [authListRes, pubUsersRes, shipmentsRes, farmersRes, ddsRes, paymentsRes] = await Promise.all([
      supabase.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      supabase.from('users').select('id, email, company_name, contact_person, company_phone, plan, billing_period, plan_ends_at, role, created_at, onboarded, checks_used_in_period'),
      supabase.from('shipments').select('id, user_id, deleted_at, created_at'),
      supabase.from('shipment_farmers').select('id, user_id, deleted_at'),
      supabase.from('dds_submissions').select('id, user_id, deleted_at'),
      supabase.from('payments').select('id, user_id, status, amount_captured'),
    ]);

    const authUsers = authListRes.data?.users ?? [];
    const pubMap = new Map((pubUsersRes.data ?? []).map((u) => [u.id, u]));

    const countByUser = <T extends { user_id: string; deleted_at?: string | null }>(rows: T[]) => {
      const m = new Map<string, { active: number; deleted: number; total: number }>();
      for (const r of rows) {
        const cur = m.get(r.user_id) ?? { active: 0, deleted: 0, total: 0 };
        cur.total++;
        if (r.deleted_at) cur.deleted++;
        else cur.active++;
        m.set(r.user_id, cur);
      }
      return m;
    };

    const shipCounts = countByUser(shipmentsRes.data ?? []);
    const farmCounts = countByUser(farmersRes.data ?? []);
    const ddsCounts = countByUser(ddsRes.data ?? []);

    const paidByUser = new Map<string, number>();
    for (const p of paymentsRes.data ?? []) {
      if (p.status === 'captured') {
        paidByUser.set(p.user_id, (paidByUser.get(p.user_id) ?? 0) + Number(p.amount_captured ?? 0));
      }
    }

    const users = authUsers.map((au) => {
      const pub = pubMap.get(au.id);
      const email = au.email ?? pub?.email ?? '';
      const emailType = classifyEmail(email);
      const sc = shipCounts.get(au.id) ?? { active: 0, deleted: 0, total: 0 };
      const fc = farmCounts.get(au.id) ?? { active: 0, deleted: 0, total: 0 };
      const dc = ddsCounts.get(au.id) ?? { active: 0, deleted: 0, total: 0 };
      const totalPaidPaise = paidByUser.get(au.id) ?? 0;

      // Simple lead intent score (0–100) for sorting hot prospects first
      let leadScore = 0;
      if (emailType === 'Business') leadScore += 30;
      else if (emailType === 'Personal') leadScore += 10;
      if (au.email_confirmed_at) leadScore += 10;
      if (pub?.company_name) leadScore += 10;
      if (sc.total > 0) leadScore += 20;
      if (fc.total >= 5) leadScore += 15;
      else if (fc.total > 0) leadScore += 8;
      if (dc.total > 0) leadScore += 15;
      if (emailType === 'Internal' || emailType === 'Disposable') leadScore = 0;

      return {
        id: au.id,
        email,
        emailType,
        hasPublicRow: Boolean(pub),
        companyName: pub?.company_name || '',
        contactPerson: pub?.contact_person || (au.user_metadata?.full_name as string) || '',
        phone: pub?.company_phone || '',
        plan: pub?.plan || 'Free',
        billingPeriod: pub?.billing_period || null,
        planEndsAt: pub?.plan_ends_at || null,
        onboarded: Boolean(pub?.onboarded),
        checksUsed: Number(pub?.checks_used_in_period ?? 0),
        emailConfirmed: Boolean(au.email_confirmed_at),
        provider: (au.app_metadata?.provider as string) || 'email',
        createdAt: au.created_at,
        lastSignInAt: au.last_sign_in_at || null,
        shipments: sc,
        farmers: fc,
        dds: dc,
        totalPaidPaise,
        leadScore: Math.min(100, leadScore),
      };
    });

    // Sort: highest leadScore first, then most recent login
    users.sort((a, b) => {
      if (b.leadScore !== a.leadScore) return b.leadScore - a.leadScore;
      const ta = a.lastSignInAt ? new Date(a.lastSignInAt).getTime() : 0;
      const tb = b.lastSignInAt ? new Date(b.lastSignInAt).getTime() : 0;
      return tb - ta;
    });

    return NextResponse.json({ users });
  } catch (err) {
    console.error('[api/admin/users] Error:', err);
    return NextResponse.json({ error: 'Failed to load users' }, { status: 500 });
  }
}
