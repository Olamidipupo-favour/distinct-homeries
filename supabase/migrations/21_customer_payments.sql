-- Migration 21: allow logged-in customers to pay for their own orders
drop policy if exists "payments_customer_create" on public.payments;
create policy "payments_customer_create" on public.payments for insert to authenticated
with check (exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

drop policy if exists "orders_customer_update_payment" on public.orders;
create policy "orders_customer_update_payment" on public.orders for update to authenticated
using (customer_id = auth.uid())
with check (customer_id = auth.uid());
