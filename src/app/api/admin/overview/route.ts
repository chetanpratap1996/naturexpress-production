import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin, classifyEmail } from '@/lib/adminAuth';
import { CANONICAL_PLANS } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('errorResponse' in admin) return admin.errorResponse;
  const { supabase } = admin;

  try {
    const [
      authListRes,
      publicUsersRes,
      shipmentsRes,
      farmersRes,
      ddsRes,
      paymentsRes,
      planPricingRes,
      auditCountRes,
    ] = await Promise.all([
      supabase.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      supabase.from('users').select('id, email, company_name, plan, plan_ends_at, created_at'),
      supabase.from('shipments').select('id, user_id, deleted_at'),
      supabase.from('shipment_farmers').select('id, user_id, deleted_at'),
      supabase.from('dds_submissions').select('id, user_id, deleted_at'),
      supabase.from('payments').select('id, user_id, status, amount_requested, amount_captured, currency, gateway, gateway_order_id, gateway_txn_id, gateway_response, created_at, confirmed_at').order('created_at', { ascending: false }).limit(100),
      supabase.from('plan_pricing').select('*').order('plan'),
      supabase.from('audit_log').select('id', { count: 'exact', head: true }),
    ]);

    const authUsers = authListRes.data?.users ?? [];
    const pubUsers = publicUsersRes.data ?? [];
    const shipments = shipmentsRes.data ?? [];
    const farmers = farmersRes.data ?? [];
    const dds = ddsRes.data ?? [];
    const payments = paymentsRes.data ?? [];
    const dbPricing = planPricingRes.data ?? [];

    const now = Date.now();
    const d7 = 7 * 24 * 60 * 60 * 1000;
    const d30 = 30 * 24 * 60 * 60 * 1000;

    const pubMap = new Map(pubUsers.map((u) => [u.id, u]));

    let confirmedCount = 0;
    let active7d = 0;
    let active30d = 0;
    let businessLeads = 0;
    let missingPublicRow = 0;

    for (const au of authUsers) {
      if (au.email_confirmed_at) confirmedCount++;
      const last = au.last_sign_in_at ? new Date(au.last_sign_in_at).getTime() : 0;
      if (last && now - last <= d7) active7d++;
      if (last && now - last <= d30) active30d++;
      if (classifyEmail(au.email) === 'Business') businessLeads++;
      if (!pubMap.has(au.id)) missingPublicRow++;
    }

    const totalRevenuePaise = payments
      .filter((p) => p.status === 'captured')
      .reduce((sum, p) => sum + Number(p.amount_captured ?? 0), 0);

    // Quick Razorpay configuration health (never exposes secrets)
    const rzpKeyId = process.env.RAZORPAY_KEY_ID ?? '';
    const rzpHealth = {
      keyIdSet: Boolean(rzpKeyId),
      keySecretSet: Boolean(process.env.RAZORPAY_KEY_SECRET),
      webhookSecretSet: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      publicKeySet: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),
      mode: rzpKeyId.startsWith('rzp_live_') ? 'live' : rzpKeyId.startsWith('rzp_test_') ? 'test' : 'unknown',
    };

    const emailHealth = {
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      founderAlertEmail:
        process.env.FOUNDER_ALERT_EMAIL ||
        process.env.ADMIN_EMAILS?.split(',')[0]?.trim() ||
        'chetanpratap1996@gmail.com',
    };

    // Compare DB plan_pricing against canonical config
    const pricingSync = Object.values(CANONICAL_PLANS).map((cp) => {
      const dbRow = dbPricing.find((r) => r.plan === cp.key);
      const expectedAnnual = cp.pricePaise.annual ?? (cp.pricePaise.quarterly ? cp.pricePaise.quarterly * 4 : 0);
      return {
        plan: cp.key,
        canonicalDisplay: `${cp.displayPrice} ${cp.displayPeriod}`,
        expectedAnnualPaise: expectedAnnual,
        dbAnnualPaise: dbRow ? Number(dbRow.price_annual ?? 0) : null,
        dbActive: dbRow ? Boolean(dbRow.is_active) : false,
        inSync: Boolean(dbRow && dbRow.is_active && Number(dbRow.price_annual ?? 0) === expectedAnnual),
      };
    });

    return NextResponse.json({
      kpis: {
        totalAuthUsers: authUsers.length,
        totalPublicUsers: pubUsers.length,
        missingPublicRow,
        confirmedCount,
        active7d,
        active30d,
        businessLeads,
        paidUsers: pubUsers.filter((u) => u.plan && u.plan !== 'Free').length,
        totalRevenuePaise,
        totalShipments: shipments.length,
        activeShipments: shipments.filter((s) => !s.deleted_at).length,
        deletedShipments: shipments.filter((s) => Boolean(s.deleted_at)).length,
        totalFarmers: farmers.length,
        activeFarmers: farmers.filter((f) => !f.deleted_at).length,
        deletedFarmers: farmers.filter((f) => Boolean(f.deleted_at)).length,
        totalDds: dds.length,
        activeDds: dds.filter((d) => !d.deleted_at).length,
        auditLogCount: auditCountRes.count ?? 0,
      },
      payments,
      pricingSync,
      health: {
        razorpay: rzpHealth,
        email: emailHealth,
      },
    });
  } catch (err) {
    console.error('[api/admin/overview] Error:', err);
    return NextResponse.json({ error: 'Failed to load admin overview' }, { status: 500 });
  }
}
