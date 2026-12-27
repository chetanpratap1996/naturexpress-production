-- Migration: Audit P0 Security, Multi-Tenancy & 5-Year Audit Retention Hardening
-- Safe, idempotent migration — run in Supabase Dashboard -> SQL Editor

-- 1. Restrict canonical_plots SELECT policy to row owner only (prevent cross-tenant GPS/yield leak)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'canonical_plots' AND policyname = 'Authenticated read canonical plots'
  ) THEN
    DROP POLICY "Authenticated read canonical plots" ON public.canonical_plots;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'canonical_plots' AND policyname = 'Users read own canonical plots'
  ) THEN
    CREATE POLICY "Users read own canonical plots"
      ON public.canonical_plots
      FOR SELECT
      USING (auth.uid() = owner_user_id);
  END IF;
END $$;

-- 2. Protect 5-year mandatory EUDR audit bundles from accidental cascade deletion
DO $$
DECLARE
  fk_name TEXT;
BEGIN
  SELECT c.conname INTO fk_name
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND t.relname = 'audit_bundles'
    AND c.contype = 'f'
    AND pg_get_constraintdef(c.oid) LIKE '%shipment_id%'
    AND pg_get_constraintdef(c.oid) LIKE '%ON DELETE CASCADE%';

  IF fk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.audit_bundles DROP CONSTRAINT %I', fk_name);
    ALTER TABLE public.audit_bundles
      ADD CONSTRAINT audit_bundles_shipment_id_fkey
      FOREIGN KEY (shipment_id) REFERENCES public.shipments(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- 3. Prevent duplicate and self-looping edges in lot_genealogy_edges
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'lot_genealogy_edges_no_self_loop'
  ) THEN
    ALTER TABLE public.lot_genealogy_edges
      ADD CONSTRAINT lot_genealogy_edges_no_self_loop CHECK (parent_lot_id <> child_lot_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'lot_genealogy_edges_unique_pair'
  ) THEN
    ALTER TABLE public.lot_genealogy_edges
      ADD CONSTRAINT lot_genealogy_edges_unique_pair UNIQUE (parent_lot_id, child_lot_id);
  END IF;
END $$;

-- 4. Atomic Canonical Plot Yield Claim RPC (prevents concurrent double-selling race condition)
CREATE OR REPLACE FUNCTION public.atomic_claim_canonical_plot(
  p_token TEXT,
  p_season TEXT,
  p_owner_user_id UUID,
  p_commodity TEXT,
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_area_ha NUMERIC,
  p_capacity_kg NUMERIC,
  p_requested_kg NUMERIC
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.canonical_plots%ROWTYPE;
  v_remaining NUMERIC;
BEGIN
  IF p_requested_kg <= 0 THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Requested kg must be greater than 0.');
  END IF;

  SELECT * INTO v_row
  FROM public.canonical_plots
  WHERE canonical_token = p_token AND harvest_season = p_season
  FOR UPDATE;

  IF NOT FOUND THEN
    IF p_requested_kg > p_capacity_kg THEN
      RETURN jsonb_build_object(
        'allowed', false,
        'seasonal_capacity_kg', p_capacity_kg,
        'claimed_kg', 0,
        'remaining_kg', p_capacity_kg,
        'reason', format('Requested %s kg exceeds biological yield ceiling (%s kg).', p_requested_kg, p_capacity_kg)
      );
    END IF;

    INSERT INTO public.canonical_plots (
      canonical_token, owner_user_id, harvest_season, commodity,
      gps_latitude, gps_longitude, area_ha, seasonal_capacity_kg, claimed_kg, status
    ) VALUES (
      p_token, p_owner_user_id, p_season, p_commodity,
      p_lat, p_lng, p_area_ha, p_capacity_kg, p_requested_kg, 'verified'
    );

    RETURN jsonb_build_object(
      'allowed', true,
      'seasonal_capacity_kg', p_capacity_kg,
      'claimed_kg', p_requested_kg,
      'remaining_kg', p_capacity_kg - p_requested_kg
    );
  END IF;

  IF v_row.status = 'quarantined' THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'seasonal_capacity_kg', v_row.seasonal_capacity_kg,
      'claimed_kg', v_row.claimed_kg,
      'remaining_kg', 0,
      'reason', 'Plot is quarantined by Orbital Watchtower.'
    );
  END IF;

  v_remaining := GREATEST(0, v_row.seasonal_capacity_kg - v_row.claimed_kg);
  IF p_requested_kg > v_remaining THEN
    RETURN jsonb_build_object(
      'allowed', false,
      'seasonal_capacity_kg', v_row.seasonal_capacity_kg,
      'claimed_kg', v_row.claimed_kg,
      'remaining_kg', v_remaining,
      'reason', format('Double-selling blocked: only %s kg remaining out of %s kg.', v_remaining, v_row.seasonal_capacity_kg)
    );
  END IF;

  UPDATE public.canonical_plots
  SET claimed_kg = claimed_kg + p_requested_kg, updated_at = NOW()
  WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'allowed', true,
    'seasonal_capacity_kg', v_row.seasonal_capacity_kg,
    'claimed_kg', v_row.claimed_kg + p_requested_kg,
    'remaining_kg', v_remaining - p_requested_kg
  );
END;
$$;

-- 5. Atomic Silo Allocation RPC (prevents concurrent over-allocation of clean silos)
CREATE OR REPLACE FUNCTION public.atomic_allocate_silo_lot(
  p_silo_id UUID,
  p_user_id UUID,
  p_shipment_id UUID,
  p_allocated_kg NUMERIC,
  p_farmer_ids JSONB
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_silo RECORD;
  v_remaining NUMERIC;
  v_alloc_id UUID;
BEGIN
  IF p_allocated_kg <= 0 THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Allocated kg must be positive.');
  END IF;

  SELECT s.id, s.total_converted_kg, s.allocated_kg, s.status, a.user_id
  INTO v_silo
  FROM public.clean_silos s
  JOIN public.aggregators a ON a.id = s.aggregator_id
  WHERE s.id = p_silo_id
  FOR UPDATE OF s;

  IF NOT FOUND OR v_silo.user_id <> p_user_id THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Silo not found or access denied.');
  END IF;

  IF v_silo.status = 'contaminated_locked' THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'Cannot allocate from contaminated silo.');
  END IF;

  v_remaining := COALESCE(v_silo.total_converted_kg, 0) - COALESCE(v_silo.allocated_kg, 0);
  IF p_allocated_kg > v_remaining THEN
    RETURN jsonb_build_object('allowed', false, 'reason', format('Requested %s kg exceeds remaining silo balance (%s kg).', p_allocated_kg, v_remaining));
  END IF;

  INSERT INTO public.lot_allocations (silo_id, shipment_id, exporter_user_id, allocated_kg, declaration_in_excess_plots)
  VALUES (p_silo_id, p_shipment_id, p_user_id, p_allocated_kg, p_farmer_ids)
  RETURNING id INTO v_alloc_id;

  UPDATE public.clean_silos
  SET allocated_kg = COALESCE(allocated_kg, 0) + p_allocated_kg
  WHERE id = p_silo_id;

  RETURN jsonb_build_object('allowed', true, 'allocation_id', v_alloc_id, 'remaining_kg', v_remaining - p_allocated_kg);
END;
$$;

