-- 09 qr ordering
create table if not exists public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  location_id uuid references public.locations(id),
  name text not null,
  created_at timestamptz default now()
);

alter table public.locations add column if not exists code text default 'DH';
alter table public.orders add column if not exists order_number text;
alter table public.orders add column if not exists phone text;

-- RLS for restaurant_tables
alter table public.restaurant_tables enable row level security;
drop policy if exists "tables_read" on public.restaurant_tables;
create policy "tables_read" on public.restaurant_tables for select to anon, authenticated using (true);
drop policy if exists "tables_manager_write" on public.restaurant_tables;
create policy "tables_manager_write" on public.restaurant_tables for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());
