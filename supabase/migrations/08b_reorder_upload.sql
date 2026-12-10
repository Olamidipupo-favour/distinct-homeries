-- 08b: reorder + image storage
alter table public.menu_items add column if not exists display_order integer default 0;

-- storage bucket for menu images (public read)
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

-- policies for storage.objects
drop policy if exists "menu_images_public_read" on storage.objects;
create policy "menu_images_public_read" on storage.objects
  for select using (bucket_id = 'menu-images');

drop policy if exists "menu_images_auth_upload" on storage.objects;
create policy "menu_images_auth_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-images');

drop policy if exists "menu_images_auth_update" on storage.objects;
create policy "menu_images_auth_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-images');

drop policy if exists "menu_images_auth_delete" on storage.objects;
create policy "menu_images_auth_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-images');
