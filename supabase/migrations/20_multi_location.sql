-- Migration 20: multi-location support (schema + overrides)
ALTER TABLE locations ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'Africa/Lagos';
ALTER TABLE locations ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

CREATE TABLE IF NOT EXISTS menu_item_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  price NUMERIC(10,2),
  available BOOLEAN,
  prep_time_estimate INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(location_id, menu_item_id)
);

ALTER TABLE menu_item_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "menu_item_overrides_read_all" ON public.menu_item_overrides;
CREATE POLICY "menu_item_overrides_read_all" ON public.menu_item_overrides FOR SELECT USING (true);

DROP POLICY IF EXISTS "menu_item_overrides_manager_write" ON public.menu_item_overrides;
CREATE POLICY "menu_item_overrides_manager_write" ON public.menu_item_overrides FOR ALL TO authenticated
  USING (public.current_role() IN ('owner','manager'))
  WITH CHECK (public.current_role() IN ('owner','manager'));
