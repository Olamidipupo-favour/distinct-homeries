export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSelectedLocationId } from "@/lib/location";
import { MenuAdmin } from "./admin-menu-client";

export default async function AdminMenuPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/menu");
  const role = await getRole(user);
  if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

  const selected = await getSelectedLocationId();
  const { data: locations } = await supabase.from("locations").select("id,name").order("name");
  const locationId = selected || null;

  let catQ = supabase.from("categories").select("id,name,display_order,icon,location_id").order("display_order", { ascending: true });
  if (locationId) catQ = catQ.or(`location_id.is.null,location_id.eq.${locationId}`);
  const { data: categories } = await catQ;

  let itemQ = supabase.from("menu_items").select("id,name,description,price,category,available,prep_time_estimate,image_url,location_id,display_order").order("created_at", { ascending: false });
  if (locationId) itemQ = itemQ.or(`location_id.is.null,location_id.eq.${locationId}`);
  const { data: items } = await itemQ;

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl">
        <h1 className="mt-3 text-[32px] font-normal">Menu Management</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage categories, items, prices, and availability. Shared items (no location) apply to all locations.</p>
        <MenuAdmin
          initialItems={items ?? []}
          initialCategories={categories ?? []}
          locationId={locationId}
        />
      </div>
    </main>
  );
}
