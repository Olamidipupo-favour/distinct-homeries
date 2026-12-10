-- 10 order lifecycle
create table if not exists public.order_status_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users(id),
  reason text,
  created_at timestamptz default now()
);

alter table public.order_status_log enable row level security;
drop policy if exists "osl_staff_read" on public.order_status_log;
create policy "osl_staff_read" on public.order_status_log for select to authenticated
  using (public.current_role() in ('owner','manager','cashier','kitchen'));
drop policy if exists "osl_anon_read_own" on public.order_status_log;
-- anon can read logs for their order via order_number join handled in app; keep anon denied here.

-- transition validator
create or replace function public.transition_order(
  p_order_id uuid,
  p_new_status text,
  p_reason text,
  p_user_id uuid
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from text;
  v_allowed boolean := false;
begin
  select status into v_from from public.orders where id = p_order_id;
  if v_from is null then raise exception 'order not found'; end if;

  if p_new_status = 'cancelled' then
    if p_reason is null or char_length(p_reason) < 1 or char_length(p_reason) > 100 then
      raise exception 'cancel reason required (1-100 chars)';
    end if;
    v_allowed := v_from in ('placed','accepted','in_prep','ready');
  elsif v_from = 'placed' and p_new_status = 'accepted' then v_allowed := true;
  elsif v_from = 'accepted' and p_new_status = 'in_prep' then v_allowed := true;
  elsif v_from = 'in_prep' and p_new_status = 'ready' then v_allowed := true;
  elsif v_from = 'ready' and p_new_status = 'picked_up' then v_allowed := true;
  else v_allowed := false;
  end if;

  if not v_allowed then
    raise exception 'invalid transition % -> %', v_from, p_new_status;
  end if;

  update public.orders set status = p_new_status, updated_at = now() where id = p_order_id;
  insert into public.order_status_log (order_id, from_status, to_status, changed_by, reason)
  values (p_order_id, v_from, p_new_status, p_user_id, p_reason);
end;
$$;

-- auto-cancel stale orders (TTL 2 hours)
create or replace function public.cancel_stale_orders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  n integer := 0;
begin
  for rec in
    select id from public.orders
    where status in ('placed','accepted','in_prep','ready')
      and created_at < now() - interval '2 hours'
  loop
    perform public.transition_order(rec.id, 'cancelled', 'timeout', null);
    n := n + 1;
  end loop;
  return n;
end;
$$;
