-- 23 pickup code flow
alter table public.orders add column if not exists pickup_code text;

-- backfill existing rows
update public.orders set pickup_code = lpad((floor(random() * 10000))::int::text, 4, '0') where pickup_code is null;

-- trigger to generate code on insert
create or replace function public.set_pickup_code()
returns trigger
language plpgsql
as $$
begin
  if new.pickup_code is null then
    new.pickup_code := lpad((floor(random() * 10000))::int::text, 4, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_set_pickup_code on public.orders;
create trigger trg_set_pickup_code
  before insert on public.orders
  for each row execute function public.set_pickup_code();

-- verify pickup by code
create or replace function public.verify_pickup_code(p_order_id uuid, p_code text, p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_from text;
begin
  select pickup_code, status into v_code, v_from from public.orders where id = p_order_id;
  if v_code is null or v_code <> p_code then
    insert into public.pickup_verifications (order_id, attempted_name, result, user_id, reason)
    values (p_order_id, p_code, 'fail', p_user_id, 'bad_code');
    return false;
  end if;
  if v_from not in ('ready','picked_up') then
    return false;
  end if;
  update public.orders
    set status = 'picked_up', picked_up_at = now(), override_reason = null, updated_at = now()
    where id = p_order_id;
  insert into public.order_status_log (order_id, from_status, to_status, changed_by, reason)
  values (p_order_id, v_from, 'picked_up', p_user_id, 'pickup_code');
  insert into public.pickup_verifications (order_id, attempted_name, result, user_id, reason)
  values (p_order_id, p_code, 'success', p_user_id, 'pickup_code');
  return true;
end;
$$;
