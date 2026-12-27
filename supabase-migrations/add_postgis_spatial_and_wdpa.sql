-- Migration: PostGIS Spatial Engine + Official WDPA Protected Areas + JRC GFC 2020 Index
-- Safe, idempotent migration for Supabase (Postgres + PostGIS)
-- Run in Supabase Dashboard -> SQL Editor (or via supabase db push)

-- 1. Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;

-- 2. Add real PostGIS geometry columns + ellipsoidal area to shipment_farmers
ALTER TABLE public.shipment_farmers
  ADD COLUMN IF NOT EXISTS geom geometry(Geometry, 4326) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS area_ellipsoidal_ha DOUBLE PRECISION DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_shipment_farmers_geom_gist
  ON public.shipment_farmers USING GIST (geom);

-- 3. Add real PostGIS geometry column to canonical_plots
ALTER TABLE public.canonical_plots
  ADD COLUMN IF NOT EXISTS geom geometry(Geometry, 4326) DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_canonical_plots_geom_gist
  ON public.canonical_plots USING GIST (geom);

-- 4. Helper trigger: keep shipment_farmers.geom & ellipsoidal area synced from GeoJSON/lat/lng
CREATE OR REPLACE FUNCTION public.sync_shipment_farmer_geom()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_geom geometry(Geometry, 4326);
  v_gtype text;
BEGIN
  IF NEW.geometry_geojson IS NOT NULL THEN
    BEGIN
      v_geom := ST_SetSRID(ST_MakeValid(ST_GeomFromGeoJSON(NEW.geometry_geojson::text)), 4326);
    EXCEPTION WHEN OTHERS THEN
      v_geom := NULL;
    END;
  END IF;

  IF v_geom IS NULL AND NEW.gps_latitude IS NOT NULL AND NEW.gps_longitude IS NOT NULL THEN
    v_geom := ST_SetSRID(ST_MakePoint(NEW.gps_longitude, NEW.gps_latitude), 4326);
  END IF;

  NEW.geom := v_geom;

  IF v_geom IS NOT NULL THEN
    v_gtype := GeometryType(v_geom);
    IF v_gtype IN ('POLYGON', 'MULTIPOLYGON') THEN
      NEW.area_ellipsoidal_ha := ROUND((ST_Area(v_geom::geography) / 10000.0)::numeric, 4)::double precision;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_shipment_farmer_geom ON public.shipment_farmers;
CREATE TRIGGER trg_sync_shipment_farmer_geom
  BEFORE INSERT OR UPDATE OF geometry_geojson, gps_latitude, gps_longitude
  ON public.shipment_farmers
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_shipment_farmer_geom();

-- Helper trigger: keep canonical_plots.geom synced from lat/lng
CREATE OR REPLACE FUNCTION public.sync_canonical_plot_geom()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.gps_latitude IS NOT NULL AND NEW.gps_longitude IS NOT NULL THEN
    NEW.geom := ST_SetSRID(ST_MakePoint(NEW.gps_longitude, NEW.gps_latitude), 4326);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_canonical_plot_geom ON public.canonical_plots;
CREATE TRIGGER trg_sync_canonical_plot_geom
  BEFORE INSERT OR UPDATE OF gps_latitude, gps_longitude
  ON public.canonical_plots
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_canonical_plot_geom();

-- Backfill existing rows safely (idempotent)
UPDATE public.shipment_farmers
SET geom = CASE
  WHEN geometry_geojson IS NOT NULL THEN
    ST_SetSRID(ST_MakeValid(ST_GeomFromGeoJSON(geometry_geojson::text)), 4326)
  WHEN gps_latitude IS NOT NULL AND gps_longitude IS NOT NULL THEN
    ST_SetSRID(ST_MakePoint(gps_longitude, gps_latitude), 4326)
  ELSE NULL
END
WHERE geom IS NULL AND (geometry_geojson IS NOT NULL OR (gps_latitude IS NOT NULL AND gps_longitude IS NOT NULL));

UPDATE public.shipment_farmers
SET area_ellipsoidal_ha = ROUND((ST_Area(geom::geography) / 10000.0)::numeric, 4)::double precision
WHERE geom IS NOT NULL
  AND GeometryType(geom) IN ('POLYGON', 'MULTIPOLYGON')
  AND area_ellipsoidal_ha IS NULL;

UPDATE public.canonical_plots
SET geom = ST_SetSRID(ST_MakePoint(gps_longitude, gps_latitude), 4326)
WHERE geom IS NULL AND gps_latitude IS NOT NULL AND gps_longitude IS NOT NULL;

-- 5. Official WDPA Protected Areas table (load real shapefiles/GeoJSON via ogr2ogr or import script)
CREATE TABLE IF NOT EXISTS public.wdpa_protected_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wdpa_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  designation TEXT DEFAULT NULL,
  iucn_cat TEXT DEFAULT NULL,
  iso3 TEXT NOT NULL DEFAULT 'IND',
  severity TEXT NOT NULL DEFAULT 'core' CHECK (severity IN ('core', 'buffer')),
  source_version TEXT DEFAULT 'WDPA',
  geom geometry(MultiPolygon, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wdpa_protected_areas_geom_gist
  ON public.wdpa_protected_areas USING GIST (geom);

CREATE INDEX IF NOT EXISTS idx_wdpa_protected_areas_iso3
  ON public.wdpa_protected_areas (iso3);

ALTER TABLE public.wdpa_protected_areas ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'wdpa_protected_areas' AND policyname = 'Authenticated read WDPA protected areas'
  ) THEN
    CREATE POLICY "Authenticated read WDPA protected areas"
      ON public.wdpa_protected_areas
      FOR SELECT
      USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
  END IF;
END $$;

-- 6. Real PostGIS WDPA overlap RPC (returns exact polygon intersection + area)
CREATE OR REPLACE FUNCTION public.check_wdpa_overlap(
  p_geojson jsonb DEFAULT NULL,
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL
)
RETURNS TABLE (
  wdpa_id text,
  name text,
  designation text,
  iucn_cat text,
  severity text,
  overlap_area_ha double precision,
  source_version text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plot geometry(Geometry, 4326);
BEGIN
  IF p_geojson IS NOT NULL THEN
    BEGIN
      v_plot := ST_SetSRID(ST_MakeValid(ST_GeomFromGeoJSON(p_geojson::text)), 4326);
    EXCEPTION WHEN OTHERS THEN
      v_plot := NULL;
    END;
  END IF;

  IF v_plot IS NULL AND p_lat IS NOT NULL AND p_lng IS NOT NULL THEN
    v_plot := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326);
  END IF;

  IF v_plot IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    w.wdpa_id,
    w.name,
    w.designation,
    w.iucn_cat,
    w.severity,
    CASE
      WHEN GeometryType(v_plot) IN ('POLYGON', 'MULTIPOLYGON') THEN
        ROUND((ST_Area(ST_Intersection(w.geom, v_plot)::geography) / 10000.0)::numeric, 4)::double precision
      ELSE 0.0::double precision
    END AS overlap_area_ha,
    w.source_version
  FROM public.wdpa_protected_areas w
  WHERE ST_Intersects(w.geom, v_plot)
  ORDER BY CASE w.severity WHEN 'core' THEN 0 ELSE 1 END, overlap_area_ha DESC
  LIMIT 5;
END;
$$;

-- 7. Instant polygon-vs-polygon overlap detection within a shipment (GiST-indexed)
CREATE OR REPLACE FUNCTION public.find_overlapping_plots(
  p_shipment_id uuid,
  p_geojson jsonb,
  p_exclude_farmer_id uuid DEFAULT NULL
)
RETURNS TABLE (
  farmer_id uuid,
  farmer_name text,
  overlap_area_ha double precision
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_plot geometry(Geometry, 4326);
BEGIN
  IF p_geojson IS NULL THEN
    RETURN;
  END IF;

  v_plot := ST_SetSRID(ST_MakeValid(ST_GeomFromGeoJSON(p_geojson::text)), 4326);

  RETURN QUERY
  SELECT
    sf.id AS farmer_id,
    sf.farmer_name,
    ROUND((ST_Area(ST_Intersection(sf.geom, v_plot)::geography) / 10000.0)::numeric, 4)::double precision AS overlap_area_ha
  FROM public.shipment_farmers sf
  WHERE sf.shipment_id = p_shipment_id
    AND sf.deleted_at IS NULL
    AND sf.geom IS NOT NULL
    AND (p_exclude_farmer_id IS NULL OR sf.id <> p_exclude_farmer_id)
    AND ST_Intersects(sf.geom, v_plot)
  ORDER BY overlap_area_ha DESC
  LIMIT 10;
END;
$$;

-- 8. Official EU JRC Global Forest Cover 2020 tile registry (for authoritative tile URLs & cached checks)
CREATE TABLE IF NOT EXISTS public.jrc_gfc_2020_tiles (
  tile_id TEXT PRIMARY KEY,
  bounds geometry(Polygon, 4326) NOT NULL,
  dataset_version TEXT NOT NULL DEFAULT 'GFC2020_V2',
  tile_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jrc_gfc_2020_tiles_bounds_gist
  ON public.jrc_gfc_2020_tiles USING GIST (bounds);

ALTER TABLE public.jrc_gfc_2020_tiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'jrc_gfc_2020_tiles' AND policyname = 'Authenticated read JRC GFC 2020 tiles'
  ) THEN
    CREATE POLICY "Authenticated read JRC GFC 2020 tiles"
      ON public.jrc_gfc_2020_tiles
      FOR SELECT
      USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
  END IF;
END $$;
