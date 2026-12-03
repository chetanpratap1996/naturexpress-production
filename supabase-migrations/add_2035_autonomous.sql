-- Migration: 2035 Autonomous Compliance Infrastructure
-- Safe, idempotent migration for Supabase

-- 1. Canonical Plot Registry (Cross-Exporter Anti-Double-Selling Token)
CREATE TABLE IF NOT EXISTS public.canonical_plots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_token TEXT NOT NULL,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  harvest_season TEXT NOT NULL,
  commodity TEXT NOT NULL DEFAULT 'Coffee',
  gps_latitude DOUBLE PRECISION NOT NULL,
  gps_longitude DOUBLE PRECISION NOT NULL,
  area_ha NUMERIC(10, 2) NOT NULL,
  seasonal_capacity_kg NUMERIC(12, 2) NOT NULL,
  claimed_kg NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'verified' CHECK (status IN ('verified', 'quarantined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (canonical_token, harvest_season)
);

CREATE INDEX IF NOT EXISTS idx_canonical_plots_token ON public.canonical_plots(canonical_token);

ALTER TABLE public.canonical_plots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'canonical_plots' AND policyname = 'Authenticated read canonical plots'
  ) THEN
    CREATE POLICY "Authenticated read canonical plots"
      ON public.canonical_plots
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'canonical_plots' AND policyname = 'Users insert canonical plots'
  ) THEN
    CREATE POLICY "Users insert canonical plots"
      ON public.canonical_plots
      FOR INSERT
      WITH CHECK (auth.uid() = owner_user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'canonical_plots' AND policyname = 'Users update own canonical plots'
  ) THEN
    CREATE POLICY "Users update own canonical plots"
      ON public.canonical_plots
      FOR UPDATE
      USING (auth.uid() = owner_user_id);
  END IF;
END $$;

-- 2. 24/7 Orbital Watchtower Alerts
CREATE TABLE IF NOT EXISTS public.watchtower_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shipment_id UUID REFERENCES public.shipments(id) ON DELETE SET NULL,
  farmer_id UUID REFERENCES public.shipment_farmers(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'critical',
  detail TEXT NOT NULL,
  quarantined BOOLEAN NOT NULL DEFAULT TRUE,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_watchtower_alerts_user ON public.watchtower_alerts(user_id);

ALTER TABLE public.watchtower_alerts ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'watchtower_alerts' AND policyname = 'Users read own watchtower alerts'
  ) THEN
    CREATE POLICY "Users read own watchtower alerts"
      ON public.watchtower_alerts
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;
