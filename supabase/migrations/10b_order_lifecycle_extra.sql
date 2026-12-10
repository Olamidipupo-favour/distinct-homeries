-- 10b: auto-accept after 60s (opt-in via function flag) and verified pickup

create or replace function public.auto_accept_old_orders()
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
    where status = 'placed'
      and created_at < now() - interval '60 seconds'
  loop
    perform public.transition_order(rec.id, 'accepted', null, null);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- verified pickup: only from 'ready'
create or replace function public.verify_pickup(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_from text;
begin
  select status into v_from from public.orders where id = p_order_id;
  if v_from is null or v_from <> 'ready' then
    raise exception 'order not ready';
  end if;
  update public.orders set status = 'picked_up', updated_at = now() where id = p_order_id;
  insert into public.order_status_log (order_id, from_status, to_status, changed_by)
  values (p_order_id, 'ready', 'picked_up', null);
end;
$$;
