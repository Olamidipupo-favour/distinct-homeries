-- Migration 22: allow logged-in customers to cancel their own order before prep
create or replace function public.cancel_customer_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_customer uuid;
begin
  select status, customer_id into v_status, v_customer from public.orders where id = p_order_id;
  if v_customer is null or v_customer <> auth.uid() then
    raise exception 'Not allowed';
  end if;
  if v_status not in ('placed','accepted') then
    raise exception 'Cannot cancel at this stage';
  end if;
  update public.orders set status = 'cancelled' where id = p_order_id;
end;
$$;
grant execute on function public.cancel_customer_order(uuid) to authenticated;
