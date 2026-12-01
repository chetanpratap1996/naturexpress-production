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
