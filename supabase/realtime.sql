-- Enable Realtime for required tables (run in Supabase SQL editor)
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table order_items;
alter publication supabase_realtime add table menu_items;
alter publication supabase_realtime add table ingredients;
