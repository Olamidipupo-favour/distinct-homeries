-- 08 menu config

-- categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  location_id uuid references public.locations(id),
  name text not null,
  display_order integer default 0,
  icon text,
  created_at timestamptz default now()
);

-- validation constraints on menu_items
do $$
begin
  if not exists (select 1 from pg_constraint where conname='menu_items_name_len') then
    alter table public.menu_items add constraint menu_items_name_len check (char_length(name) between 1 and 50);
  end if;
  if not exists (select 1 from pg_constraint where conname='menu_items_desc_len') then
    alter table public.menu_items add constraint menu_items_desc_len check (description is null or char_length(description) <= 200);
  end if;
  if not exists (select 1 from pg_constraint where conname='menu_items_price_pos') then
    alter table public.menu_items add constraint menu_items_price_pos check (price > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='menu_items_cat_len') then
    alter table public.menu_items add constraint menu_items_cat_len check (category is null or char_length(category) <= 30);
  end if;
  if not exists (select 1 from pg_constraint where conname='menu_items_prep_range') then
    alter table public.menu_items add constraint menu_items_prep_range check (prep_time_estimate is null or (prep_time_estimate between 1 and 60));
  end if;
end $$;

-- duplicate name within location (soft-delete-aware: available=false items don't count)
create or replace function public.menu_items_no_duplicate_name()
returns trigger
language plpgsql
as $$
begin
  if exists (
    select 1 from public.menu_items
    where location_id is not distinct from new.location_id
      and lower(name) = lower(new.name)
      and available = true
      and id <> new.id
  ) and new.available = true then
    raise exception 'Duplicate menu item name within location';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_menu_items_no_duplicate_name on public.menu_items;
create trigger trg_menu_items_no_duplicate_name
  before insert or update on public.menu_items
  for each row execute procedure public.menu_items_no_duplicate_name();

-- RLS for categories
alter table public.categories enable row level security;
drop policy if exists "categories_read" on public.categories;
create policy "categories_read" on public.categories for select to authenticated using (true);
drop policy if exists "categories_anon_read" on public.categories;
create policy "categories_anon_read" on public.categories for select to anon using (true);
drop policy if exists "categories_manager_write" on public.categories;
create policy "categories_manager_write" on public.categories for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());

-- updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists trg_menu_items_touch on public.menu_items;
create trigger trg_menu_items_touch before update on public.menu_items
  for each row execute procedure public.touch_updated_at();
