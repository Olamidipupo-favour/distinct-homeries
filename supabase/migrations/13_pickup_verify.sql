-- 13 pickup verification
alter table public.orders add column if not exists picked_up_at timestamptz;
alter table public.orders add column if not exists override_reason text;

create table if not exists public.pickup_verifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  attempted_name text,
  result text not null check (result in ('success','fail','override')),
  user_id uuid references auth.users(id),
  reason text,
  created_at timestamptz default now()
);

-- verify pickup by customer name (called from app after client-side checks)
create or replace function public.record_pickup_success(p_order_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
  set status = 'picked_up',
      picked_up_at = now(),
      override_reason = null,
      updated_at = now()
  where id = p_order_id;
  insert into public.order_status_log (order_id, from_status, to_status, changed_by)
  values (p_order_id, 'ready', 'picked_up', p_user_id);
  insert into public.pickup_verifications (order_id, attempted_name, result, user_id)
  values (p_order_id, (select customer_name from public.orders where id = p_order_id), 'success', p_user_id);
end;
$$;

-- manager override
create or replace function public.manager_override_pickup(p_order_id uuid, p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
  set status = 'picked_up',
      picked_up_at = now(),
      override_reason = 'manager_override',
      updated_at = now()
  where id = p_order_id;
  insert into public.order_status_log (order_id, from_status, to_status, changed_by)
  values (p_order_id, 'ready', 'picked_up', p_user_id);
  insert into public.pickup_verifications (order_id, attempted_name, result, user_id, reason)
  values (p_order_id, null, 'override', p_user_id, 'manager_override');
  return true;
end;
$$;
