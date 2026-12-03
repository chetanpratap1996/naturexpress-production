-- Migration: Enable Row Level Security (RLS) on all public tables that were missing it
-- Safe, idempotent migration — run in Supabase Dashboard -> SQL Editor

-- 1. legality_documents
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

-- 2. aggregators
ALTER TABLE public.aggregators ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'aggregators' AND policyname = 'Users manage own aggregators'
  ) THEN
    CREATE POLICY "Users manage own aggregators"
      ON public.aggregators
      FOR ALL
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 3. aggregator_farmers (scoped via parent aggregators.user_id)
ALTER TABLE public.aggregator_farmers ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'aggregator_farmers' AND policyname = 'Users manage own aggregator farmers'
  ) THEN
    CREATE POLICY "Users manage own aggregator farmers"
      ON public.aggregator_farmers
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.aggregators a
          WHERE a.id = aggregator_id AND a.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.aggregators a
          WHERE a.id = aggregator_id AND a.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 4. clean_silos (scoped via parent aggregators.user_id)
ALTER TABLE public.clean_silos ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'clean_silos' AND policyname = 'Users manage own clean silos'
  ) THEN
    CREATE POLICY "Users manage own clean silos"
      ON public.clean_silos
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.aggregators a
          WHERE a.id = aggregator_id AND a.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.aggregators a
          WHERE a.id = aggregator_id AND a.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 5. silo_intakes (scoped via clean_silos -> aggregators.user_id)
ALTER TABLE public.silo_intakes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'silo_intakes' AND policyname = 'Users manage own silo intakes'
  ) THEN
    CREATE POLICY "Users manage own silo intakes"
      ON public.silo_intakes
      FOR ALL
      USING (
        EXISTS (
          SELECT 1 FROM public.clean_silos s
          JOIN public.aggregators a ON a.id = s.aggregator_id
          WHERE s.id = silo_id AND a.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.clean_silos s
          JOIN public.aggregators a ON a.id = s.aggregator_id
          WHERE s.id = silo_id AND a.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 6. lot_allocations
ALTER TABLE public.lot_allocations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'lot_allocations' AND policyname = 'Users manage own lot allocations'
  ) THEN
    CREATE POLICY "Users manage own lot allocations"
      ON public.lot_allocations
      FOR ALL
      USING (auth.uid() = exporter_user_id)
      WITH CHECK (auth.uid() = exporter_user_id);
  END IF;
END $$;
