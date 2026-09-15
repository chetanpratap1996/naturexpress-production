-- Migration: Add EORI number field to users table
-- Required for EU TRACES NT portal submissions (EUDR compliance)
-- Run this in Supabase Dashboard → SQL Editor

ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS company_eori TEXT DEFAULT NULL;

COMMENT ON COLUMN public.users.company_eori IS 'EU EORI number - mandatory for TRACES NT DDS submissions';
