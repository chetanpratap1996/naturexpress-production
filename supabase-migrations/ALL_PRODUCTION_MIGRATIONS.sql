-- === add_company_eori.sql ===
-- Migration: Add EORI number field to users table
-- Required for EU TRACES NT portal submissions (EUDR compliance)
-- Run this in Supabase Dashboard â†’ SQL Editor

ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS company_eori TEXT DEFAULT NULL;

COMMENT ON COLUMN public.users.company_eori IS 'EU EORI number - mandatory for TRACES NT DDS submissions';


-- === add_eudr_polygons_and_evidence.sql ===
-- Migration: Add EUDR Polygon GeoJSON, Satellite Evidence, and Passport Token
-- Run this in Supabase Dashboard -> SQL Editor

ALTER TABLE public.shipment_farmers
  ADD COLUMN IF NOT EXISTS geometry_geojson JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS geometry_type TEXT DEFAULT 'Point',
  ADD COLUMN IF NOT EXISTS ndvi_2020 DOUBLE PRECISION DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS ndvi_current DOUBLE PRECISION DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS tree_cover_loss_ha DOUBLE PRECISION DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS satellite_provider TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS satellite_evidence JSONB DEFAULT NULL;

ALTER TABLE public.dds_submissions
  ADD COLUMN IF NOT EXISTS geojson_payload JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS passport_token TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS traces_reference_number TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS traces_submitted_at TIMESTAMPTZ DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_dds_passport_token ON public.dds_submissions(passport_token);

-- Optional: Mass-balance lot mixing table for curing houses & FPOs
CREATE TABLE IF NOT EXISTS public.shipment_lots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shipment_id UUID NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  farmer_id UUID REFERENCES public.shipment_farmers(id) ON DELETE SET NULL,
  lot_code TEXT NOT NULL,
  green_coffee_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  share_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  harvest_date DATE DEFAULT NULL,
  curing_house TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shipment_lots_shipment ON public.shipment_lots(shipment_id);

ALTER TABLE public.shipment_lots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'shipment_lots' AND policyname = 'Users manage own shipment lots'
  ) THEN
    CREATE POLICY "Users manage own shipment lots"
      ON public.shipment_lots
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;


-- === add_legality_and_mass_balance.sql ===
-- Phase 2 & 4: Legality Document Vault, Batch Mass-Balance & AI OCR Metadata
-- Safe, idempotent migration for Supabase

ALTER TABLE public.shipment_farmers
  ADD COLUMN IF NOT EXISTS yield_kg NUMERIC(12, 2),
  ADD COLUMN IF NOT EXISTS harvest_date DATE,
  ADD COLUMN IF NOT EXISTS board_source TEXT,
  ADD COLUMN IF NOT EXISTS board_plot_id TEXT,
  ADD COLUMN IF NOT EXISTS legality_status TEXT DEFAULT 'pending';

ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS mass_balance_verified BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS country_risk_tier TEXT DEFAULT 'Low',
  ADD COLUMN IF NOT EXISTS filing_role TEXT DEFAULT 'indian_exporter_handoff';

CREATE TABLE IF NOT EXISTS public.legality_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  shipment_id UUID,
  farmer_id UUID,
  doc_type TEXT NOT NULL CHECK (doc_type IN (
    'RTC_Khasra_Khatauni',
    'Land_Lease_Deed',
    'Forest_Harvest_Permit',
    'Tax_Labor_Compliance',
    'Farmer_Declaration',
    'FPIC_Consent',
    'Other'
  )),
  document_number TEXT,
  issuing_authority TEXT,
  file_url TEXT,
  ocr_extracted_data JSONB,
  area_mismatch_flagged BOOLEAN DEFAULT FALSE,
  verified_status TEXT DEFAULT 'pending' CHECK (verified_status IN ('pending', 'verified', 'rejected')),
  retention_until TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '5 years'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_legality_docs_user ON public.legality_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_legality_docs_shipment ON public.legality_documents(shipment_id);
CREATE INDEX IF NOT EXISTS idx_legality_docs_farmer ON public.legality_documents(farmer_id);

ALTER TABLE public.legality_documents ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'legality_documents' AND policyname = 'Users manage own legality documents'
  ) THEN
    CREATE POLICY "Users manage own legality documents"
      ON public.legality_documents
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;


-- === add_aggregators_and_silos.sql ===
-- Step 1: Middleman / Aggregator Catchment Pools, Clean EU Silos & Lot Allocations
-- Supports 1-3 middlemen, Blind-ID privacy, Processing Conversion Factors & Declaration in Excess

CREATE TABLE IF NOT EXISTS public.aggregators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'mandi_aggregator' CHECK (role IN (
    'village_collector',
    'mandi_aggregator',
    'curing_works',
    'fpo'
  )),
  phone TEXT,
  district TEXT,
  state TEXT,
  blind_id_mode BOOLEAN DEFAULT TRUE,
  portal_token UUID DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.aggregator_farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregator_id UUID NOT NULL REFERENCES public.aggregators(id) ON DELETE CASCADE,
  masked_code TEXT NOT NULL,
  farmer_name TEXT NOT NULL,
  phone_private TEXT,
  cultivator_type TEXT DEFAULT 'owner' CHECK (cultivator_type IN ('owner', 'leased', 'sharecropper', 'ancestral')),
  landowner_name TEXT,
  survey_number TEXT,
  village TEXT,
  district TEXT,
  state TEXT,
  gps_latitude DOUBLE PRECISION NOT NULL,
  gps_longitude DOUBLE PRECISION NOT NULL,
  land_area_hectares NUMERIC(10, 2) NOT NULL DEFAULT 1.0,
  geometry_geojson JSONB,
  satellite_status TEXT DEFAULT 'pending',
  deforestation_detected BOOLEAN DEFAULT FALSE,
  annual_yield_cap_kg NUMERIC(12, 2) DEFAULT 0,
  allocated_kg_ytd NUMERIC(12, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.clean_silos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregator_id UUID NOT NULL REFERENCES public.aggregators(id) ON DELETE CASCADE,
  silo_name TEXT NOT NULL,
  commodity TEXT NOT NULL DEFAULT 'Coffee',
  processing_stage TEXT NOT NULL DEFAULT 'green_bean',
  conversion_factor NUMERIC(6, 4) NOT NULL DEFAULT 1.0,
  window_start DATE NOT NULL DEFAULT CURRENT_DATE,
  window_end DATE,
  total_raw_kg NUMERIC(12, 2) DEFAULT 0,
  total_converted_kg NUMERIC(12, 2) DEFAULT 0,
  allocated_kg NUMERIC(12, 2) DEFAULT 0,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'sealed', 'contaminated_locked')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.silo_intakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  silo_id UUID NOT NULL REFERENCES public.clean_silos(id) ON DELETE CASCADE,
  aggregator_farmer_id UUID NOT NULL REFERENCES public.aggregator_farmers(id) ON DELETE CASCADE,
  raw_weight_kg NUMERIC(12, 2) NOT NULL,
  converted_weight_kg NUMERIC(12, 2) NOT NULL,
  intake_date DATE NOT NULL DEFAULT CURRENT_DATE,
  weighbridge_ref TEXT,
  verified_clean BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lot_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  silo_id UUID NOT NULL REFERENCES public.clean_silos(id) ON DELETE CASCADE,
  shipment_id UUID,
  exporter_user_id UUID NOT NULL,
  allocated_kg NUMERIC(12, 2) NOT NULL,
  declaration_in_excess_plots JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aggregators_user ON public.aggregators(user_id);
CREATE INDEX IF NOT EXISTS idx_agg_farmers_agg ON public.aggregator_farmers(aggregator_id);
CREATE INDEX IF NOT EXISTS idx_clean_silos_agg ON public.clean_silos(aggregator_id);
CREATE INDEX IF NOT EXISTS idx_silo_intakes_silo ON public.silo_intakes(silo_id);
CREATE INDEX IF NOT EXISTS idx_lot_alloc_silo ON public.lot_allocations(silo_id);

ALTER TABLE public.aggregators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aggregator_farmers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clean_silos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.silo_intakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'aggregators' AND policyname = 'Users manage own aggregators') THEN
    CREATE POLICY "Users manage own aggregators" ON public.aggregators FOR ALL
      USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'aggregator_farmers' AND policyname = 'Users manage own aggregator farmers') THEN
    CREATE POLICY "Users manage own aggregator farmers" ON public.aggregator_farmers FOR ALL
      USING (EXISTS (SELECT 1 FROM public.aggregators a WHERE a.id = aggregator_id AND a.user_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.aggregators a WHERE a.id = aggregator_id AND a.user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'clean_silos' AND policyname = 'Users manage own clean silos') THEN
    CREATE POLICY "Users manage own clean silos" ON public.clean_silos FOR ALL
      USING (EXISTS (SELECT 1 FROM public.aggregators a WHERE a.id = aggregator_id AND a.user_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.aggregators a WHERE a.id = aggregator_id AND a.user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'silo_intakes' AND policyname = 'Users manage own silo intakes') THEN
    CREATE POLICY "Users manage own silo intakes" ON public.silo_intakes FOR ALL
      USING (EXISTS (SELECT 1 FROM public.clean_silos s JOIN public.aggregators a ON a.id = s.aggregator_id WHERE s.id = silo_id AND a.user_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.clean_silos s JOIN public.aggregators a ON a.id = s.aggregator_id WHERE s.id = silo_id AND a.user_id = auth.uid()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'lot_allocations' AND policyname = 'Users manage own lot allocations') THEN
    CREATE POLICY "Users manage own lot allocations" ON public.lot_allocations FOR ALL
      USING (auth.uid() = exporter_user_id) WITH CHECK (auth.uid() = exporter_user_id);
  END IF;
END $$;


-- === create_invitations.sql ===
-- Migration: Create invitations table for Team management
-- Run this in Supabase Dashboard -> SQL Editor if not already present

CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_invited_by ON public.invitations(invited_by);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'invitations' AND policyname = 'Users can manage own invitations'
  ) THEN
    CREATE POLICY "Users can manage own invitations"
      ON public.invitations
      FOR ALL
      USING (auth.uid() = invited_by)
      WITH CHECK (auth.uid() = invited_by);
  END IF;
END $$;

