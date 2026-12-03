-- Migration: Kisan Value Loop (Farmer Digital Passport, Khata Ledger, EUDR Bonus & Privacy Consent)
-- Run this in Supabase Dashboard -> SQL Editor

-- 1. Extend shipment_farmers with farmer-benefit & privacy fields
ALTER TABLE public.shipment_farmers
  ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS consent_data_privacy BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS kisan_passport_token TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS eudr_tier TEXT DEFAULT 'Standard',
  ADD COLUMN IF NOT EXISTS eudr_bonus_inr_per_kg NUMERIC(10,2) DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS idx_shipment_farmers_kisan_token
  ON public.shipment_farmers(kisan_passport_token)
  WHERE kisan_passport_token IS NOT NULL;

-- Backfill kisan_passport_token for existing farmers that do not have one yet
UPDATE public.shipment_farmers
SET kisan_passport_token = encode(gen_random_bytes(12), 'hex')
WHERE kisan_passport_token IS NULL;

-- 2. Farmer Digital Khata (Harvest & Sales Ledger)
CREATE TABLE IF NOT EXISTS public.farmer_ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES public.shipment_farmers(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('harvest', 'sale')),
  season TEXT DEFAULT NULL,
  crop_name TEXT NOT NULL,
  quantity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  rate_inr_per_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  bonus_inr_per_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount_inr NUMERIC(14,2) NOT NULL DEFAULT 0,
  buyer_name TEXT DEFAULT NULL,
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'partial')),
  source_channel TEXT NOT NULL DEFAULT 'dashboard' CHECK (source_channel IN ('dashboard', 'whatsapp_photo', 'whatsapp_voice', 'field_capture', 'dds_export')),
  receipt_number TEXT DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_farmer_ledger_farmer_id ON public.farmer_ledger_entries(farmer_id);
CREATE INDEX IF NOT EXISTS idx_farmer_ledger_user_id ON public.farmer_ledger_entries(user_id);

ALTER TABLE public.farmer_ledger_entries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'farmer_ledger_entries' AND policyname = 'Users manage own farmer ledger'
  ) THEN
    CREATE POLICY "Users manage own farmer ledger"
      ON public.farmer_ledger_entries
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
