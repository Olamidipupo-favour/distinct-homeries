-- 07 inventory: allow stock_warning status (migration)
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('placed','accepted','in_prep','ready','picked_up','cancelled','stock_warning'));

-- Decrement inventory when order is accepted
create or replace function public.decrement_inventory_for_order()
returns trigger
language plpgsql
security definer
as $$
declare
  rec record;
  ing record;
  new_stock numeric;
  has_negative boolean := false;
begin
  if new.status = 'accepted' and old.status is distinct from 'accepted' then
    for rec in
      select oi.menu_item_id, oi.quantity
      from public.order_items oi
      where oi.order_id = new.id
    loop
      for ing in
        select r.ingredient_id, r.quantity as recipe_qty, i.stock
        from public.recipes r
        join public.ingredients i on i.id = r.ingredient_id
        where r.menu_item_id = rec.menu_item_id
      loop
        new_stock := ing.stock - (ing.recipe_qty * rec.quantity);
        update public.ingredients set stock = new_stock where id = ing.ingredient_id;
        insert into public.manual_entries (location_id, type, data, entered_by)
        values (
          new.location_id,
          'inventory_adj',
          jsonb_build_object(
            'source', 'order_accept',
            'order_id', new.id,
            'ingredient_id', ing.ingredient_id,
            'before', ing.stock,
            'after', new_stock,
            'delta', -(ing.recipe_qty * rec.quantity),
            'reason', 'order_accepted'
          ),
          new.customer_id
        );
        if new_stock < 0 then has_negative := true; end if;
      end loop;
    end loop;

    if has_negative then
      new.status := 'stock_warning';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_decrement_inventory_for_order on public.orders;
create trigger trg_decrement_inventory_for_order
  before update on public.orders
  for each row execute procedure public.decrement_inventory_for_order();
