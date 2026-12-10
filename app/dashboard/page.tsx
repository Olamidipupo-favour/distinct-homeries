export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DashboardShell } from "./dashboard-shell";
import { Card } from "@/components/ui";

export default async function DashboardPage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/dashboard");
 const role = await getRole(user);
 if (!role) redirect("/login?next=/dashboard");

 const name = (user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "there";

 // Customer: fetch recent orders
 let recentOrders: { order_number: string; status: string; total: number; created_at: string }[] = [];
 let todayOrders = 0;
 let todayRevenue = 0;
 let pendingKitchen = 0;
 if (role === "customer") {
  const { data } = await supabase
   .from("orders")
   .select("order_number,status,total,created_at")
   .eq("customer_id", user.id)
   .order("created_at", { ascending: false })
   .limit(5);
  recentOrders = (data ?? []) as any;
 } else if (role === "owner" || role === "manager") {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
   .from("orders")
   .select("total,status")
   .gte("created_at", `${today}T00:00:00`)
   .lte("created_at", `${today}T23:59:59.999`);
  const valid = (data ?? []).filter((o: any) => o.status !== "cancelled");
  todayOrders = valid.length;
  todayRevenue = valid.reduce((s: number, o: any) => s + Number(o.total), 0);
 } else if (role === "kitchen") {
  const { data } = await supabase
   .from("orders")
   .select("id")
   .in("status", ["placed", "accepted", "in_prep"]);
  pendingKitchen = (data ?? []).length;
 }

 return (
  <DashboardShell role={role}>
   <div className="mx-auto max-w-5xl px-6 py-10">
    <h1 className="text-[32px] font-normal">Welcome back, {name}</h1>
    <p className="mt-2 text-sm text-muted-foreground">
     Signed in as <span className="capitalize text-foreground">{role}</span>.
    </p>

    {role === "customer" ? (
     <div className="mt-8">
      <h2 className="text-lg font-semibold">Recent orders</h2>
      {recentOrders.length === 0 ? (
       <Card className="mt-4 p-6">
        <p className="text-sm text-muted-foreground">No orders yet. Place your first order to get started.</p>
       </Card>
      ) : (
       <div className="mt-4 space-y-3">
        {recentOrders.map((o) => (
         <Card key={o.order_number} className="p-4">
          <div className="flex items-center justify-between gap-3">
           <div>
            <p className="text-sm font-medium text-foreground">#{o.order_number}</p>
            <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
           </div>
           <div className="text-right">
            <p className="text-sm font-medium text-foreground">₦{Number(o.total).toFixed(2)}</p>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground capitalize">{o.status}</span>
           </div>
          </div>
         </Card>
        ))}
       </div>
      )}
     </div>
    ) : role === "owner" || role === "manager" ? (
     <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Today&apos;s orders</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">{todayOrders}</p>
      </Card>
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Today&apos;s revenue</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">₦{todayRevenue.toFixed(2)}</p>
      </Card>
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Date</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">{new Date().toLocaleDateString()}</p>
      </Card>
     </div>
    ) : role === "kitchen" ? (
     <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Pending orders</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">{pendingKitchen}</p>
       <p className="mt-1 text-xs text-muted-foreground">placed, accepted, in prep</p>
      </Card>
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Date</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">{new Date().toLocaleDateString()}</p>
      </Card>
     </div>
    ) : (
     <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card className="p-5">
       <p className="text-sm text-muted-foreground">Date</p>
       <p className="mt-1 text-2xl font-semibold text-foreground">{new Date().toLocaleDateString()}</p>
      </Card>
     </div>
    )}
   </div>
  </DashboardShell>
 );
}
