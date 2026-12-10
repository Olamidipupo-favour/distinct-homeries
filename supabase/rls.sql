-- RLS policies (clean/idempotent pass)
-- Helper functions (security definer to avoid RLS recursion)
create or replace function public.current_profile()
returns user_profiles
language sql
security definer
set search_path = public
stable
as $$
  select * from public.user_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.is_admin_or_manager()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role in ('owner','manager')
  );
$$;

create or replace function public.current_role()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select role from public.user_profiles where id = auth.uid() limit 1;
$$;

-- LOCATIONS
drop policy if exists "locations_read_authenticated" on public.locations;
create policy "locations_read_authenticated" on public.locations for select to authenticated using (true);
drop policy if exists "locations_owner_write" on public.locations;
create policy "locations_owner_write" on public.locations for all to authenticated
  using (public.current_role() = 'owner')
  with check (public.current_role() = 'owner');

-- USER PROFILES
drop policy if exists "profiles_read_own" on public.user_profiles;
create policy "profiles_read_own" on public.user_profiles for select to authenticated
  using (id = auth.uid() or public.is_admin_or_manager());
drop policy if exists "profiles_insert_own" on public.user_profiles;
create policy "profiles_insert_own" on public.user_profiles for insert to authenticated
  with check (id = auth.uid());
drop policy if exists "profiles_owner_manager_update" on public.user_profiles;
create policy "profiles_owner_manager_update" on public.user_profiles for update to authenticated
  using (public.is_admin_or_manager());

-- MENU ITEMS
drop policy if exists "menu_read_available" on public.menu_items;
create policy "menu_read_available" on public.menu_items for select using (available = true);
drop policy if exists "menu_staff_read_all" on public.menu_items;
create policy "menu_staff_read_all" on public.menu_items for select to authenticated
  using (public.current_role() in ('owner','manager','cashier','kitchen'));
drop policy if exists "menu_manager_owner_write" on public.menu_items;
create policy "menu_manager_owner_write" on public.menu_items for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());

-- INGREDIENTS / RECIPES
drop policy if exists "ingredients_staff_read" on public.ingredients;
create policy "ingredients_staff_read" on public.ingredients for select to authenticated
  using (public.current_role() in ('owner','manager','kitchen'));
drop policy if exists "ingredients_manager_owner_write" on public.ingredients;
create policy "ingredients_manager_owner_write" on public.ingredients for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());
drop policy if exists "recipes_staff_read" on public.recipes;
create policy "recipes_staff_read" on public.recipes for select to authenticated
  using (public.current_role() in ('owner','manager','kitchen','cashier'));
drop policy if exists "recipes_manager_owner_write" on public.recipes;
create policy "recipes_manager_owner_write" on public.recipes for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());

-- ORDERS
drop policy if exists "orders_customer_insert" on public.orders;
create policy "orders_customer_insert" on public.orders for insert to anon, authenticated
  with check (true);
drop policy if exists "orders_customer_read_own" on public.orders;
create policy "orders_customer_read_own" on public.orders for select to authenticated
  using (customer_id = auth.uid());
drop policy if exists "orders_staff_read_location" on public.orders;
create policy "orders_staff_read_location" on public.orders for select to authenticated
  using (public.current_role() in ('owner','manager','cashier','kitchen'));
drop policy if exists "orders_staff_update" on public.orders;
create policy "orders_staff_update" on public.orders for update to authenticated
  using (public.current_role() in ('owner','manager','cashier','kitchen'));

-- ORDER ITEMS
drop policy if exists "order_items_insert" on public.order_items;
create policy "order_items_insert" on public.order_items for insert to anon, authenticated with check (true);
drop policy if exists "order_items_read_own" on public.order_items;
create policy "order_items_read_own" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.current_role() in ('owner','manager','cashier','kitchen'))));
drop policy if exists "order_items_staff_read" on public.order_items;
create policy "order_items_staff_read" on public.order_items for select to authenticated
  using (public.current_role() in ('owner','manager','cashier','kitchen'));

-- PAYMENTS
drop policy if exists "payments_staff_read" on public.payments;
create policy "payments_staff_read" on public.payments for select to authenticated
  using (public.current_role() in ('owner','manager','cashier'));
drop policy if exists "payments_cashier_create" on public.payments;
create policy "payments_cashier_create" on public.payments for insert to authenticated
  with check (public.current_role() in ('owner','manager','cashier'));
drop policy if exists "payments_manager_update" on public.payments;
create policy "payments_manager_update" on public.payments for update to authenticated
  using (public.is_admin_or_manager());

-- MANUAL ENTRIES
drop policy if exists "manual_entries_manager_read" on public.manual_entries;
create policy "manual_entries_manager_read" on public.manual_entries for select to authenticated
  using (public.is_admin_or_manager());
drop policy if exists "manual_entries_manager_write" on public.manual_entries;
create policy "manual_entries_manager_write" on public.manual_entries for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());

-- PROMO CODES
drop policy if exists "promo_codes_read_active" on public.promo_codes;
create policy "promo_codes_read_active" on public.promo_codes for select using (active = true);
drop policy if exists "promo_codes_manager_write" on public.promo_codes;
create policy "promo_codes_manager_write" on public.promo_codes for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());

-- WAIT TIME LOGS
drop policy if exists "wait_time_logs_staff_read" on public.wait_time_logs;
create policy "wait_time_logs_staff_read" on public.wait_time_logs for select to authenticated
  using (public.current_role() in ('owner','manager','kitchen'));
drop policy if exists "wait_time_logs_staff_insert" on public.wait_time_logs;
create policy "wait_time_logs_staff_insert" on public.wait_time_logs for insert to authenticated
  with check (public.current_role() in ('owner','manager','kitchen','cashier'));

-- Menu item overrides
alter table public.menu_item_overrides enable row level security;
drop policy if exists "menu_item_overrides_read_all" on public.menu_item_overrides;
create policy "menu_item_overrides_read_all" on public.menu_item_overrides for select using (true);
drop policy if exists "menu_item_overrides_manager_write" on public.menu_item_overrides;
create policy "menu_item_overrides_manager_write" on public.menu_item_overrides for all to authenticated
  using (public.current_role() in ('owner','manager'))
  with check (public.current_role() in ('owner','manager'));
