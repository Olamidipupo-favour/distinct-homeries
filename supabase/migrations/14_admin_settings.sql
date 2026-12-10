create table if not exists public.app_settings (
  key text primary key,
  value text not null
);
alter table public.app_settings enable row level security;
drop policy if exists "settings_read" on public.app_settings;
create policy "settings_read" on public.app_settings for select to authenticated using (true);
drop policy if exists "settings_manager_write" on public.app_settings;
create policy "settings_manager_write" on public.app_settings for all to authenticated
  using (public.is_admin_or_manager())
  with check (public.is_admin_or_manager());
