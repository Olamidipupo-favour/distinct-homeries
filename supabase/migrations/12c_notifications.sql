-- 12c: notification when order becomes ready
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  type text not null,
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);

alter table public.notifications enable row level security;
drop policy if exists "notifications_own_select" on public.notifications;
create policy "notifications_own_select" on public.notifications for select to authenticated using (user_id = auth.uid());

create or replace function public.notify_order_ready()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'ready' and (old.status is null or old.status <> 'ready') then
    insert into public.notifications (user_id, type, message)
    values ((select customer_id from public.orders where id = new.id), 'order_ready', 'Your order is ready for pickup.');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_order_ready on public.orders;
create trigger trg_notify_order_ready
  after update on public.orders
  for each row execute procedure public.notify_order_ready();
