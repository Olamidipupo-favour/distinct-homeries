export const instant = false;

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSelectedLocationId } from "@/lib/location";
import { KpiCards, Alerts, RecentOrders, Exports, LocationComparison } from "./dashboard-sections";

type Range = "today" | "7d" | "30d";

function rangeStart(range: Range): string {
 const d = new Date();
 if (range === "today") { d.setHours(0, 0, 0, 0); }
 else if (range === "7d") { d.setDate(d.getDate() - 7); }
 else { d.setDate(d.getDate() - 30); }
 return d.toISOString();
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ range?: string; location?: string }> }) {
 const sp = await searchParams;
 const range = (["today", "7d", "30d"].includes(sp.range ?? "") ? sp.range : "today") as Range;
 const selectedLocation = await getSelectedLocationId();
 const locationFilter = sp.location || selectedLocation || null;

 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/admin");
 const role = await getRole(user);
 if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

 // Profile location for managers
 const { data: profile } = await supabase.from("user_profiles").select("location_id").eq("id", user.id).maybeSingle();
 const assignedLocation = profile?.location_id ?? null;
 const effectiveLocation = role === "manager" ? (assignedLocation ?? locationFilter) : locationFilter;

 const { data: locations } = await supabase.from("locations").select("id,name").order("name");

 const start = rangeStart(range);
 let ordersQ = supabase
  .from("orders")
  .select("id,order_number,status,total,created_at,picked_up_at,customer_name,location_id")
  .gte("created_at", start)
  .order("created_at", { ascending: false });
 if (effectiveLocation) ordersQ = ordersQ.eq("location_id", effectiveLocation);
 const { data: orders } = await ordersQ;

 const orderRows = orders ?? [];
 const activeStatuses = new Set(["placed", "accepted", "in_prep", "ready"]);
 const revenue = orderRows.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total ?? 0), 0);
 const ordersCount = orderRows.filter((o) => o.status !== "cancelled").length;
 const activeOrders = orderRows.filter((o) => activeStatuses.has(o.status)).length;
 const prepTimes = orderRows
  .filter((o) => o.picked_up_at && o.created_at)
  .map((o) => (new Date(o.picked_up_at!).getTime() - new Date(o.created_at).getTime()) / 60000)
  .filter((m) => m >= 0);
 const avgPrep = prepTimes.length ? prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length : 0;

 // Recent orders (last 10)
 const recent = orderRows.slice(0, 10);

 // Low stock alerts
 let ingQ = supabase.from("ingredients").select("id,name,current_stock,low_stock_threshold,location_id");
 if (effectiveLocation) ingQ = ingQ.eq("location_id", effectiveLocation);
 const { data: ingredients } = await ingQ;
 const lowStock = (ingredients ?? []).filter((i) => Number(i.current_stock) <= Number(i.low_stock_threshold));

 // Pending manual entries
 let meQ = supabase.from("manual_entries").select("id,type,created_at,location_id").is("approved_by", null).order("created_at", { ascending: false }).limit(20);
 if (effectiveLocation) meQ = meQ.eq("location_id", effectiveLocation);
 const { data: pendingEntries } = await meQ;

 // Revenue by location (owner/manager)
 let byLocation: { name: string; revenue: number; orders: number }[] = [];
 if (role === "owner" || role === "manager") {
  const { data: allOrders } = await supabase
   .from("orders")
   .select("location_id,total,status")
   .gte("created_at", start);
  const locMap = new Map((locations ?? []).map((l) => [l.id, l.name]));
  const agg = new Map<string, { revenue: number; orders: number }>();
  for (const o of allOrders ?? []) {
   if (o.status === "cancelled") continue;
   const cur = agg.get(o.location_id) ?? { revenue: 0, orders: 0 };
   cur.revenue += Number(o.total ?? 0);
   cur.orders += 1;
   agg.set(o.location_id, cur);
  }
  byLocation = Array.from(agg.entries()).map(([id, v]) => ({ name: locMap.get(id) ?? id, ...v }));
 }

 const exportBase = `/api/admin/export?range=${range}${effectiveLocation ? `&location=${effectiveLocation}` : ""}`;

 return (
  <main className="min-h-screen bg-background px-6 py-10 text-foreground">
   <div className="mx-auto max-w-6xl">
    <h1 className="mt-3 text-[32px] font-normal">Admin</h1>
    <p className="mt-2 text-sm text-muted-foreground">Dashboard, orders, alerts and exports.</p>

    {/* Filters */}
    <div className="mt-6 flex flex-wrap items-center gap-3">
     <div className="flex gap-1">
      {(["today", "7d", "30d"] as Range[]).map((r) => (
       <Link key={r} href={`/admin?range=${r}`} className={`rounded px-3 py-1 text-sm ${range === r ? "bg-brand text-background" : "bg-card text-muted-foreground"}`}>{r}</Link>
      ))}
     </div>
     <div className="ml-auto">
      <Exports exportBase={exportBase} />
     </div>
    </div>

    <KpiCards revenue={revenue} ordersCount={ordersCount} avgPrep={avgPrep} activeOrders={activeOrders} range={range} />
    <Alerts lowStock={lowStock} pendingEntries={pendingEntries ?? []} />
    <RecentOrders recent={recent} />
    {role === "owner" || role === "manager" ? <LocationComparison byLocation={byLocation} /> : null}
   </div>
  </main>
 );
}
