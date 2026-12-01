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
