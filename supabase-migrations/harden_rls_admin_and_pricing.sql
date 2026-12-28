-- ============================================================================
-- NatureXpress EUDR — Hardened RLS, Payment Integrity & Pricing Sync
-- ============================================================================

-- 1. Protect privileged billing/role columns on public.users from client edits
CREATE OR REPLACE FUNCTION public.protect_user_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
BEGIN
  -- Allow postgres superuser / service_role (backend API routes & admin tools)
  IF v_jwt_role = 'service_role' OR current_user IN ('postgres', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- Block direct client mutations to billing, quota, or role columns
  IF NEW.plan IS DISTINCT FROM OLD.plan
     OR NEW.billing_period IS DISTINCT FROM OLD.billing_period
     OR NEW.plan_started_at IS DISTINCT FROM OLD.plan_started_at
     OR NEW.plan_ends_at IS DISTINCT FROM OLD.plan_ends_at
     OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at
     OR NEW.checks_used_in_period IS DISTINCT FROM OLD.checks_used_in_period
     OR NEW.usage_period_start IS DISTINCT FROM OLD.usage_period_start
     OR NEW.role IS DISTINCT FROM OLD.role
  THEN
    RAISE EXCEPTION 'Unauthorized modification of protected billing or role columns';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_privileged_columns ON public.users;
CREATE TRIGGER trg_protect_user_privileged_columns
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_privileged_columns();

REVOKE EXECUTE ON FUNCTION public.protect_user_privileged_columns() FROM PUBLIC, anon, authenticated;

-- 2. Lock down public.payments (users can SELECT own only; writes are service_role only)
DROP POLICY IF EXISTS "payments_insert_own" ON public.payments;

-- 3. Fix search_path on increment_satellite_checks & restrict execution to service_role
CREATE OR REPLACE FUNCTION public.increment_satellite_checks(p_user_id uuid, p_count integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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

REVOKE EXECUTE ON FUNCTION public.increment_satellite_checks(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_satellite_checks(uuid, integer) TO service_role;

-- 4. Revoke EXECUTE from anon on internal SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.check_plan_limit(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_plan_limit(text) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.check_wdpa_overlap(jsonb, double precision, double precision) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_wdpa_overlap(jsonb, double precision, double precision) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_dashboard_data(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_data(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.get_shipment_detail(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_shipment_detail(uuid, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.trigger_satellite_check(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trigger_satellite_check(uuid, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.trigger_shipment_satellite_checks(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.trigger_shipment_satellite_checks(uuid, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_audit_trigger() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- 5. Lock down operator_traces_credentials (owner SELECT/INSERT/UPDATE/DELETE)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'operator_traces_credentials' AND policyname = 'operator_traces_owner_all'
  ) THEN
    CREATE POLICY operator_traces_owner_all
      ON public.operator_traces_credentials
      FOR ALL
      TO authenticated
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;

-- 6. Allow 'Growth' in plan check constraints (fixes latent Razorpay Growth checkout crash!)
ALTER TABLE public.plan_pricing DROP CONSTRAINT IF EXISTS plan_pricing_plan_check;
ALTER TABLE public.plan_pricing ADD CONSTRAINT plan_pricing_plan_check
  CHECK (plan = ANY (ARRAY['Free'::text, 'Basic'::text, 'Growth'::text, 'Pro'::text, 'Enterprise'::text]));

ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_plan_check;
ALTER TABLE public.users ADD CONSTRAINT users_plan_check
  CHECK (plan = ANY (ARRAY['Free'::text, 'Basic'::text, 'Growth'::text, 'Pro'::text, 'Enterprise'::text]));

ALTER TABLE public.organisations DROP CONSTRAINT IF EXISTS organisations_plan_check;
ALTER TABLE public.organisations ADD CONSTRAINT organisations_plan_check
  CHECK (plan = ANY (ARRAY['Free'::text, 'Basic'::text, 'Growth'::text, 'Pro'::text, 'Enterprise'::text]));

-- 7. Sync public.plan_pricing with canonical pricing (paise)
--    Growth: ₹24,999/quarter (~₹8,333/mo) -> annual equivalent ₹99,996
--    Pro:    ₹89,000/year (~₹7,417/mo)
--    Enterprise / White-Label: From ₹2,50,000/year (custom sales-assisted)
INSERT INTO public.plan_pricing (plan, price_monthly, price_annual, currency, is_active, updated_at)
VALUES
  ('Free',       0,        0,        'INR', true, now()),
  ('Growth',     833300,   9999600,  'INR', true, now()),
  ('Pro',        741700,   8900000,  'INR', true, now()),
  ('Enterprise', 0,        25000000, 'INR', true, now())
ON CONFLICT (plan) DO UPDATE SET
  price_monthly = EXCLUDED.price_monthly,
  price_annual  = EXCLUDED.price_annual,
  currency      = EXCLUDED.currency,
  is_active     = EXCLUDED.is_active,
  updated_at    = now();

-- Deactivate legacy Basic tier row (kept for historical compatibility)
UPDATE public.plan_pricing SET is_active = false, updated_at = now() WHERE plan = 'Basic';

-- Sync Growth row in plan_limits to match canonical feature limits
UPDATE public.plan_limits
SET
  max_shipments = 15,
  max_farmers_total = 500,
  max_farmers_import = 500,
  max_satellite_checks = 1000,
  max_dds = 15,
  bulk_import = true,
  supplier_portal = true,
  certificate_gen = true
WHERE plan = 'Growth';
