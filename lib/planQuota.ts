import type { SupabaseClient } from '@supabase/supabase-js';

export interface PlanQuotaLimits {
  plan: string;
  max_shipments: number;
  max_farmers_total: number;
  max_satellite_checks: number;
  max_dds: number;
  bulk_import: boolean;
}

export const DEFAULT_PLAN_LIMITS: Record<string, PlanQuotaLimits> = {
  Free:       { plan: 'Free',       max_shipments: 1,    max_farmers_total: 5,     max_satellite_checks: 5,     max_dds: 0,    bulk_import: false },
  Basic:      { plan: 'Basic',      max_shipments: 15,   max_farmers_total: 500,   max_satellite_checks: 1000,  max_dds: 15,   bulk_import: true },
  Growth:     { plan: 'Growth',     max_shipments: 15,   max_farmers_total: 500,   max_satellite_checks: 1000,  max_dds: 15,   bulk_import: true },
  Pro:        { plan: 'Pro',        max_shipments: 60,   max_farmers_total: 2500,  max_satellite_checks: 5000,  max_dds: 60,   bulk_import: true },
  Enterprise: { plan: 'Enterprise', max_shipments: 1000, max_farmers_total: 10000, max_satellite_checks: 25000, max_dds: 1000, bulk_import: true },
};

export interface EffectivePlanUsage {
  effectivePlan: string;
  expired: boolean;
  planEndsAt: string | null;
  checksUsedInPeriod: number;
  uniqueActiveFarms: number;
  limits: PlanQuotaLimits;
}

export async function getEffectivePlanAndUsage(
  supabase: SupabaseClient,
  userId: string
): Promise<EffectivePlanUsage> {
  // Query user row (gracefully handle if checks_used_in_period migration hasn't been applied yet)
  let userRow: { plan?: string | null; plan_ends_at?: string | null; checks_used_in_period?: number | null } | null = null;
  const { data: u1, error: u1Err } = await supabase
    .from('users')
    .select('plan, plan_ends_at, checks_used_in_period')
    .eq('id', userId)
    .single();

  if (u1Err && u1Err.message?.includes('checks_used_in_period')) {
    const { data: u2 } = await supabase
      .from('users')
      .select('plan, plan_ends_at')
      .eq('id', userId)
      .single();
    userRow = u2 ? { ...u2, checks_used_in_period: 0 } : null;
  } else {
    userRow = u1;
  }

  let effectivePlan = userRow?.plan || 'Free';
  const planEndsAt = userRow?.plan_ends_at ?? null;
  let expired = false;

  if (effectivePlan !== 'Free' && planEndsAt && new Date(planEndsAt).getTime() < Date.now()) {
    expired = true;
    effectivePlan = 'Free';
    // Lazily downgrade expired user
    await supabase
      .from('users')
      .update({ plan: 'Free', updated_at: new Date().toISOString() })
      .eq('id', userId);
  }

  const { data: dbLim } = await supabase
    .from('plan_limits')
    .select('plan, max_shipments, max_farmers_total, max_satellite_checks, max_dds, bulk_import')
    .eq('plan', effectivePlan)
    .single();

  const limits: PlanQuotaLimits = dbLim
    ? {
        plan: dbLim.plan,
        max_shipments: Number(dbLim.max_shipments ?? 1),
        max_farmers_total: Number(dbLim.max_farmers_total ?? 5),
        max_satellite_checks: Number(dbLim.max_satellite_checks ?? 5),
        max_dds: Number(dbLim.max_dds ?? 0),
        bulk_import: Boolean(dbLim.bulk_import),
      }
    : (DEFAULT_PLAN_LIMITS[effectivePlan] ?? DEFAULT_PLAN_LIMITS.Free);

  // Count unique active farms across shipments (reused farms don't double-count)
  const { data: farmRows } = await supabase
    .from('shipment_farmers')
    .select('farmer_name, gps_latitude, gps_longitude')
    .eq('user_id', userId)
    .is('deleted_at', null);

  const uniqueKeys = new Set<string>();
  (farmRows ?? []).forEach((f) => {
    const lat = Number(f.gps_latitude ?? 0).toFixed(4);
    const lng = Number(f.gps_longitude ?? 0).toFixed(4);
    const name = String(f.farmer_name ?? '').trim().toLowerCase();
    uniqueKeys.add(`${name}|${lat}|${lng}`);
  });

  return {
    effectivePlan,
    expired,
    planEndsAt,
    checksUsedInPeriod: Number(userRow?.checks_used_in_period ?? 0),
    uniqueActiveFarms: uniqueKeys.size,
    limits,
  };
}

export async function incrementSatelliteChecksUsed(
  supabase: SupabaseClient,
  userId: string,
  count: number
): Promise<void> {
  if (count <= 0) return;
  const { error: rpcErr } = await supabase.rpc('increment_satellite_checks', {
    p_user_id: userId,
    p_count: count,
  });

  if (rpcErr) {
    // Fallback if migration RPC is not yet deployed
    const { data: u } = await supabase
      .from('users')
      .select('checks_used_in_period')
      .eq('id', userId)
      .single();
    if (u && 'checks_used_in_period' in u) {
      await supabase
        .from('users')
        .update({ checks_used_in_period: Number(u.checks_used_in_period ?? 0) + count })
        .eq('id', userId);
    }
  }
}
