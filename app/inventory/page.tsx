export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { InventoryClient } from "./inventory-client";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";

export default async function InventoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/inventory");
  const role = await getRole(user);
  if (role !== "manager" && role !== "owner") redirect("/dashboard");

  const { data: ingredients } = await supabase
    .from("ingredients")
    .select("id,name,unit,stock,low_stock_threshold,location_id")
    .order("name");

  const { data: movements } = await supabase
    .from("manual_entries")
    .select("id,type,data,created_at,entered_by")
    .eq("type", "inventory_adj")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <DashboardShell role={role}>
      <main className="min-h-screen bg-background px-6 py-10 text-foreground">
        <div className="mx-auto max-w-6xl">
          <h1 className="mt-3 text-[32px] font-normal">Inventory</h1>
          <p className="mt-2 text-sm text-muted-foreground">Stock levels, movements, and manual adjustments.</p>
          <InventoryClient ingredients={ingredients ?? []} movements={movements ?? []} userId={user.id} />
        </div>
      </main>
    </DashboardShell>
  );
}
