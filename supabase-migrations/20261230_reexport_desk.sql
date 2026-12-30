-- supabase-migrations/20261230_reexport_desk.sql
-- NatureXpress Re-Export Desk — Production PostgreSQL Schema (Hardened RLS + Atomic RPC)
-- Follows Supabase Postgres 17 security best practices:
--   • Exact NUMERIC(20,6) kilograms everywhere (never floating point)
--   • Append-only allocations (corrections use reverses_allocation_id)
--   • Strict owner_user_id RLS policies (TO authenticated, (select auth.uid()) = owner_user_id)
--   • Atomic row-locked RPC (SECURITY INVOKER, SELECT ... FOR UPDATE)
--   • Native Postgres 17 sha256() (no external pgcrypto schema dependency)

CREATE TABLE IF NOT EXISTS public.eudr_rule_versions (
  rule_version TEXT PRIMARY KEY,
  effective_date DATE NOT NULL,
  description TEXT NOT NULL,
  rules_json JSONB NOT NULL,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reexport_parties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  party_type TEXT NOT NULL CHECK (party_type IN ('supplier', 'buyer', 'warehouse', 'broker')),
  legal_name TEXT NOT NULL,
  eori_number TEXT,
  country_code CHAR(2) NOT NULL,
  company_size TEXT CHECK (company_size IN ('micro_small', 'medium_large', 'unknown')) DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reexport_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  reference_number TEXT NOT NULL,
  verification_number_encrypted TEXT,
  filing_member_state TEXT,
  filing_year INT,
  declared_kg NUMERIC(20, 6) NOT NULL CHECK (declared_kg > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, reference_number)
);

CREATE TABLE IF NOT EXISTS public.reexport_lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  lot_code TEXT NOT NULL,
  commodity TEXT NOT NULL,
  hs_code TEXT NOT NULL,
  origin_country CHAR(2) NOT NULL,
  supplier_name TEXT,
  reference_number TEXT NOT NULL,
  verification_number_masked TEXT,
  declared_kg NUMERIC(20, 6) NOT NULL CHECK (declared_kg > 0),
  allocated_kg NUMERIC(20, 6) NOT NULL DEFAULT 0 CHECK (allocated_kg >= 0),
  role_on_lot TEXT NOT NULL DEFAULT 'first_operator' CHECK (role_on_lot IN ('first_operator', 'primary_micro_small_eu', 'downstream_operator_trader', 'transition_period_stock', 'unknown')),
  company_size TEXT NOT NULL DEFAULT 'medium_large' CHECK (company_size IN ('micro_small', 'medium_large', 'unknown')),
  entry_port TEXT,
  received_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_no_over_allocation CHECK (allocated_kg <= declared_kg),
  UNIQUE (owner_user_id, lot_code)
);

CREATE TABLE IF NOT EXISTS public.reexport_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  invoice_no TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_eori TEXT,
  destination_country CHAR(2) NOT NULL,
  customs_procedure TEXT NOT NULL CHECK (customs_procedure IN ('release_free_circulation', 'export_outside_eu', 're_import_eu', 'intra_eu_sale', 'customs_warehouse_transit', 'unknown')),
  role_on_shipment TEXT NOT NULL DEFAULT 'downstream_operator_trader' CHECK (role_on_shipment IN ('first_operator', 'primary_micro_small_eu', 'downstream_operator_trader', 'transition_period_stock', 'unknown')),
  company_size TEXT NOT NULL DEFAULT 'medium_large' CHECK (company_size IN ('micro_small', 'medium_large', 'unknown')),
  hs_code TEXT NOT NULL,
  shipment_date DATE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'allocated', 'sent_to_broker', 'cleared', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reexport_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  source_lot_id UUID NOT NULL REFERENCES public.reexport_lots(id) ON DELETE CASCADE,
  shipment_id UUID NOT NULL REFERENCES public.reexport_shipments(id) ON DELETE CASCADE,
  allocated_kg NUMERIC(20, 6) NOT NULL CHECK (allocated_kg > 0),
  conversion_factor NUMERIC(10, 6) NOT NULL DEFAULT 1 CHECK (conversion_factor > 0 AND conversion_factor <= 1),
  net_output_kg NUMERIC(20, 6) NOT NULL CHECK (net_output_kg > 0),
  reverses_allocation_id UUID REFERENCES public.reexport_allocations(id),
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.reexport_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  shipment_id UUID NOT NULL REFERENCES public.reexport_shipments(id) ON DELETE CASCADE,
  rule_version TEXT NOT NULL REFERENCES public.eudr_rule_versions(rule_version),
  rule_id TEXT NOT NULL,
  taric_code TEXT NOT NULL,
  inputs_json JSONB NOT NULL,
  explanation TEXT NOT NULL,
  source_url TEXT NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reexport_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  payload_json JSONB NOT NULL,
  event_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_reexport_lots_owner ON public.reexport_lots (owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reexport_alloc_lot ON public.reexport_allocations (source_lot_id);
CREATE INDEX IF NOT EXISTS idx_reexport_alloc_ship ON public.reexport_allocations (shipment_id);
CREATE INDEX IF NOT EXISTS idx_reexport_ship_owner ON public.reexport_shipments (owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reexport_events_owner ON public.reexport_events (owner_user_id, created_at DESC);

-- Enable RLS on ALL tables
ALTER TABLE public.eudr_rule_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reexport_events ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog for rule versions
DROP POLICY IF EXISTS "rule_versions_read_all" ON public.eudr_rule_versions;
CREATE POLICY "rule_versions_read_all"
  ON public.eudr_rule_versions FOR SELECT
  TO anon, authenticated
  USING (true);

-- Explicit owner_user_id policies for every tenant table
DROP POLICY IF EXISTS "reexport_parties_owner_all" ON public.reexport_parties;
CREATE POLICY "reexport_parties_owner_select" ON public.reexport_parties FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_parties_owner_insert" ON public.reexport_parties FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_parties_owner_update" ON public.reexport_parties FOR UPDATE TO authenticated USING ((select auth.uid()) = owner_user_id) WITH CHECK ((select auth.uid()) = owner_user_id);

DROP POLICY IF EXISTS "reexport_references_owner_select" ON public.reexport_references;
CREATE POLICY "reexport_references_owner_select" ON public.reexport_references FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_references_owner_insert" ON public.reexport_references FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_references_owner_update" ON public.reexport_references FOR UPDATE TO authenticated USING ((select auth.uid()) = owner_user_id) WITH CHECK ((select auth.uid()) = owner_user_id);

DROP POLICY IF EXISTS "reexport_lots_owner_select" ON public.reexport_lots;
CREATE POLICY "reexport_lots_owner_select" ON public.reexport_lots FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_lots_owner_insert" ON public.reexport_lots FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_lots_owner_update" ON public.reexport_lots FOR UPDATE TO authenticated USING ((select auth.uid()) = owner_user_id) WITH CHECK ((select auth.uid()) = owner_user_id);

DROP POLICY IF EXISTS "reexport_shipments_owner_select" ON public.reexport_shipments;
CREATE POLICY "reexport_shipments_owner_select" ON public.reexport_shipments FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_shipments_owner_insert" ON public.reexport_shipments FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_shipments_owner_update" ON public.reexport_shipments FOR UPDATE TO authenticated USING ((select auth.uid()) = owner_user_id) WITH CHECK ((select auth.uid()) = owner_user_id);

-- Append-only allocations & decisions & events: SELECT + INSERT only (NO UPDATE/DELETE!)
DROP POLICY IF EXISTS "reexport_allocations_owner_select" ON public.reexport_allocations;
CREATE POLICY "reexport_allocations_owner_select" ON public.reexport_allocations FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_allocations_owner_insert" ON public.reexport_allocations FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);

DROP POLICY IF EXISTS "reexport_decisions_owner_select" ON public.reexport_decisions;
CREATE POLICY "reexport_decisions_owner_select" ON public.reexport_decisions FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_decisions_owner_insert" ON public.reexport_decisions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);

DROP POLICY IF EXISTS "reexport_events_owner_select" ON public.reexport_events;
CREATE POLICY "reexport_events_owner_select" ON public.reexport_events FOR SELECT TO authenticated USING ((select auth.uid()) = owner_user_id);
CREATE POLICY "reexport_events_owner_insert" ON public.reexport_events FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = owner_user_id);

-- Atomic row-locked allocation RPC (SECURITY INVOKER — enforces RLS automatically)
CREATE OR REPLACE FUNCTION public.allocate_reexport_quantity(
  p_source_lot_id UUID,
  p_shipment_id UUID,
  p_allocated_kg NUMERIC(20, 6),
  p_conversion_factor NUMERIC(10, 6) DEFAULT 1,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := (SELECT auth.uid());
  v_declared NUMERIC(20, 6);
  v_allocated NUMERIC(20, 6);
  v_existing UUID;
  v_new_id UUID;
  v_net_out NUMERIC(20, 6);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_allocated_kg <= 0 THEN
    RAISE EXCEPTION 'allocated_kg must be greater than zero';
  END IF;
  IF p_conversion_factor <= 0 OR p_conversion_factor > 1 THEN
    RAISE EXCEPTION 'conversion_factor must be between 0 and 1';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing
    FROM public.reexport_allocations
    WHERE owner_user_id = v_uid AND idempotency_key = p_idempotency_key;
    IF v_existing IS NOT NULL THEN
      RETURN v_existing;
    END IF;
  END IF;

  SELECT declared_kg, allocated_kg
  INTO v_declared, v_allocated
  FROM public.reexport_lots
  WHERE id = p_source_lot_id AND owner_user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Source lot not found or access denied';
  END IF;

  IF (v_allocated + p_allocated_kg) > v_declared THEN
    RAISE EXCEPTION 'Over-allocation blocked: remaining=% kg, requested=% kg',
      (v_declared - v_allocated), p_allocated_kg;
  END IF;

  v_net_out := ROUND(p_allocated_kg * p_conversion_factor, 6);

  INSERT INTO public.reexport_allocations (
    owner_user_id, source_lot_id, shipment_id,
    allocated_kg, conversion_factor, net_output_kg, idempotency_key
  ) VALUES (
    v_uid, p_source_lot_id, p_shipment_id,
    p_allocated_kg, p_conversion_factor, v_net_out, p_idempotency_key
  )
  RETURNING id INTO v_new_id;

  UPDATE public.reexport_lots
  SET allocated_kg = allocated_kg + p_allocated_kg
  WHERE id = p_source_lot_id AND owner_user_id = v_uid;

  INSERT INTO public.reexport_events (
    owner_user_id, entity_type, entity_id, event_type, payload_json, event_hash
  ) VALUES (
    v_uid, 'allocation', v_new_id, 'ALLOCATED',
    jsonb_build_object(
      'lot_id', p_source_lot_id,
      'shipment_id', p_shipment_id,
      'allocated_kg', p_allocated_kg,
      'net_output_kg', v_net_out
    ),
    encode(sha256(convert_to(v_new_id::text || ':' || p_allocated_kg::text, 'UTF8')), 'hex')
  );

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.allocate_reexport_quantity(UUID, UUID, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.allocate_reexport_quantity(UUID, UUID, NUMERIC, NUMERIC, TEXT) TO authenticated;

-- Seed rule version 2026-12-30.v1
INSERT INTO public.eudr_rule_versions (rule_version, effective_date, description, rules_json)
VALUES (
  '2026-12-30.v1',
  '2026-12-30',
  'Initial public release aligned with Regulation (EU) 2025/2650 downstream simplification and TARIC codes C716, C717, Y188, Y196, C725, C720, C718.',
  '["R-C716","R-C717","R-Y188","R-Y196","R-C725","R-C720","R-C718","R-WH","R-INTRA"]'::jsonb
)
ON CONFLICT (rule_version) DO NOTHING;
