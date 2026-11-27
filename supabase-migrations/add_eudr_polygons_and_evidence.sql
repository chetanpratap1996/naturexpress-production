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
