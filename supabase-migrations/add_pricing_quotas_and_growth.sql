-- ============================================================================
-- NatureXpress EUDR: Pricing Quotas, Growth Plan, & Atomic Usage Tracking
-- ============================================================================

-- 1. Track satellite checks per billing period on users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS checks_used_in_period integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS usage_period_start timestamptz DEFAULT now();

-- 2. Upsert finalized plan_limits (keeping Basic alias for backward compatibility)
INSERT INTO public.plan_limits (plan, max_shipments, max_farmers_total, max_satellite_checks, max_dds, bulk_import)
VALUES
  ('Free',       1,     5,     5,     0,   false),
  ('Basic',      15,    500,   1000,  15,  true),
  ('Growth',     15,    500,   1000,  15,  true),
  ('Pro',        60,    2500,  5000,  60,  true),
  ('Enterprise', 1000,  10000, 25000, 1000, true)
ON CONFLICT (plan) DO UPDATE SET
  max_shipments        = EXCLUDED.max_shipments,
  max_farmers_total    = EXCLUDED.max_farmers_total,
  max_satellite_checks = EXCLUDED.max_satellite_checks,
  max_dds              = EXCLUDED.max_dds,
  bulk_import          = EXCLUDED.bulk_import;

-- 3. Atomic satellite check counter increment RPC
CREATE OR REPLACE FUNCTION public.increment_satellite_checks(
  p_user_id uuid,
  p_count integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_count integer;
BEGIN
  UPDATE public.users
  SET
    checks_used_in_period = COALESCE(checks_used_in_period, 0) + GREATEST(p_count, 0),
    updated_at = now()
  WHERE id = p_user_id
  RETURNING checks_used_in_period INTO v_new_count;

  RETURN COALESCE(v_new_count, 0);
END;
$$;
