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
