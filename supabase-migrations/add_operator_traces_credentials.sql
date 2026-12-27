-- Migration: Multi-tenant encrypted EU TRACES NT V4 operator credentials
-- Run this in Supabase Dashboard -> SQL Editor
-- Security: Encrypted columns (encrypted_ws_key, iv, auth_tag) are ONLY read/written by
-- server-side API routes using the service role key. Browser clients cannot read secrets.

CREATE TABLE IF NOT EXISTS public.operator_traces_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  environment TEXT NOT NULL CHECK (environment IN ('acceptance', 'production')),
  traces_username TEXT NOT NULL,
  ws_client_id TEXT NOT NULL,
  operator_access_identifier TEXT DEFAULT NULL,
  operator_role TEXT NOT NULL DEFAULT 'OPERATOR' CHECK (operator_role IN ('OPERATOR', 'REPRESENTATIVE_OPERATOR')),
  key_hint TEXT DEFAULT NULL,
  encrypted_ws_key TEXT NOT NULL,
  iv TEXT NOT NULL,
  auth_tag TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_echo_status TEXT DEFAULT NULL CHECK (last_echo_status IS NULL OR last_echo_status IN ('ok', 'failed')),
  last_echo_message TEXT DEFAULT NULL,
  last_echo_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, environment)
);

CREATE INDEX IF NOT EXISTS idx_operator_traces_creds_user_env
  ON public.operator_traces_credentials(user_id, environment);

-- Store TRACES V4 assigned DDS UUID separately from human referenceNumber
ALTER TABLE public.dds_submissions
  ADD COLUMN IF NOT EXISTS traces_uuid TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS traces_verification_number TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS traces_status TEXT DEFAULT NULL;

-- Strict RLS: deny direct browser access so encrypted key material is never exposed to anon/authenticated roles.
-- All reads/writes go through authenticated Next.js API routes using getSupabaseAdmin() + requireAuth().
ALTER TABLE public.operator_traces_credentials ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.operator_traces_credentials FROM anon, authenticated;
GRANT ALL ON public.operator_traces_credentials TO service_role;
