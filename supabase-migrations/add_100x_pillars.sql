-- Migration: 100x EUDR Pillars (Audit Locker, Lot Genealogy DAG, TRACES Verification)
-- Safe, idempotent migration for Supabase

-- 1. Cryptographic 5-Year Immutable Audit Locker (EUDR Art. 12 & 31)
CREATE TABLE IF NOT EXISTS public.audit_bundles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  dds_id UUID REFERENCES public.dds_submissions(id) ON DELETE SET NULL,
  reference_number TEXT NOT NULL,
  sha256_hash TEXT NOT NULL,
  bundle_payload JSONB NOT NULL,
  retention_until TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '5 years'),
  sealed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_bundles_user ON public.audit_bundles(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_bundles_shipment ON public.audit_bundles(shipment_id);
CREATE INDEX IF NOT EXISTS idx_audit_bundles_hash ON public.audit_bundles(sha256_hash);

ALTER TABLE public.audit_bundles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'audit_bundles' AND policyname = 'Users read own audit bundles'
  ) THEN
    CREATE POLICY "Users read own audit bundles"
      ON public.audit_bundles
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'audit_bundles' AND policyname = 'Users insert own audit bundles'
  ) THEN
    CREATE POLICY "Users insert own audit bundles"
      ON public.audit_bundles
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 2. N-Tier Split/Merge Lot Genealogy DAG Edges
CREATE TABLE IF NOT EXISTS public.lot_genealogy_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_lot_id UUID NOT NULL REFERENCES public.shipment_lots(id) ON DELETE CASCADE,
  child_lot_id UUID NOT NULL REFERENCES public.shipment_lots(id) ON DELETE CASCADE,
  input_raw_kg NUMERIC(12, 2) NOT NULL,
  output_converted_kg NUMERIC(12, 2) NOT NULL,
  conversion_factor NUMERIC(6, 4) NOT NULL DEFAULT 1.0000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lot_edges_parent ON public.lot_genealogy_edges(parent_lot_id);
CREATE INDEX IF NOT EXISTS idx_lot_edges_child ON public.lot_genealogy_edges(child_lot_id);

ALTER TABLE public.lot_genealogy_edges ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'lot_genealogy_edges' AND policyname = 'Users manage own lot edges'
  ) THEN
    CREATE POLICY "Users manage own lot edges"
      ON public.lot_genealogy_edges
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 3. TRACES Verification Number & Audit Hash on DDS Submissions
ALTER TABLE public.dds_submissions
  ADD COLUMN IF NOT EXISTS traces_verification_number TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS audit_bundle_hash TEXT DEFAULT NULL;
