import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";

export function KpiCards({ revenue, ordersCount, avgPrep, activeOrders, range }: { revenue: number; ordersCount: number; avgPrep: number; activeOrders: number; range: string }) {
 return (
  <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
   <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
    <span aria-hidden="true" className="mt-1 text-muted-foreground"><NavIcon name="grid" /></span>
    <div>
     <p className="text-sm text-muted-foreground">Revenue ({range})</p>
     <p className="mt-1 text-3xl font-semibold">₦{revenue.toFixed(2)}</p>
    </div>
   </div>
   <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
    <span aria-hidden="true" className="mt-1 text-muted-foreground"><NavIcon name="list" /></span>
    <div>
     <p className="text-sm text-muted-foreground">Orders</p>
     <p className="mt-1 text-3xl font-semibold">{ordersCount}</p>
    </div>
   </div>
   <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
    <span aria-hidden="true" className="mt-1 text-muted-foreground"><NavIcon name="clock" /></span>
    <div>
     <p className="text-sm text-muted-foreground">Avg prep (min)</p>
     <p className="mt-1 text-3xl font-semibold">{avgPrep.toFixed(1)}</p>
    </div>
   </div>
   <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
    <span aria-hidden="true" className="mt-1 text-muted-foreground"><NavIcon name="users" /></span>
    <div>
     <p className="text-sm text-muted-foreground">Active orders</p>
     <p className="mt-1 text-3xl font-semibold">{activeOrders}</p>
    </div>
   </div>
  </div>
 );
}

export function Alerts({ lowStock, pendingEntries }: { lowStock: { id: string; name: string; current_stock: number; low_stock_threshold: number }[]; pendingEntries: { id: string; type: string; created_at: string }[] }) {
 const items: { key: string; text: string }[] =
  lowStock.length > 0 || pendingEntries.length > 0
   ? [
    ...lowStock.map((i) => ({ key: i.id, text: `Low stock: ${i.name} (${Number(i.current_stock)} left, threshold ${Number(i.low_stock_threshold)})` })),
    ...pendingEntries.map((e) => ({ key: e.id, text: `Pending manual entry: ${e.type} (${new Date(e.created_at).toLocaleString()})` })),
   ]
   : [{ key: "clear", text: "No low stock alerts and no pending manual entries." }];
 return (
 <div className="mt-10">
  <h2 className="text-2xl font-semibold tracking-tight">Alerts</h2>
  <div className="mt-4 space-y-2">
   {items.map((r) => (
    <p key={r.key} className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-foreground">{r.text}</p>
   ))}
  </div>
 </div>
);
}

export function RecentOrders({ recent }: { recent: { id: string; order_number: string; customer_name: string | null; status: string; total: number; created_at: string }[] }) {
 return (
  <div className="mt-10">
   <h2 className="text-2xl font-semibold tracking-tight">Recent orders</h2>
   {recent.length === 0 ? (
    <div className="mt-4">
     <EmptyState
      icon={<NavIcon name="list" />}
      title="No orders yet"
      description="Orders will appear here once placed."
     />
    </div>
   ) : (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
     <table className="w-full text-sm">
      <thead><tr className="text-left text-muted-foreground"><th className="py-2 px-4">Order #</th><th className="py-2 px-4">Customer</th><th className="py-2 px-4">Status</th><th className="py-2 px-4">Total</th><th className="py-2 px-4">Created</th></tr></thead>
      <tbody>
       {recent.map((o) => (
        <tr key={o.id} className="border-t border-border">
         <td className="py-2 px-4">{o.order_number}</td>
         <td className="py-2 px-4">{o.customer_name ?? "—"}</td>
         <td className="py-2 px-4">{o.status}</td>
         <td className="py-2 px-4">₦{Number(o.total).toFixed(2)}</td>
         <td className="py-2 px-4">{new Date(o.created_at).toLocaleString()}</td>
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   )}
  </div>
 );
}

export function Exports({ exportBase }: { exportBase: string }) {
 const items = [
  { type: "orders", label: "Orders" },
  { type: "payments", label: "Payments" },
  { type: "inventory", label: "Inventory" },
  { type: "staff_time", label: "Staff time" },
 ];
 return (
  <details className="relative">
   <summary className="list-none cursor-pointer rounded-full border border-border bg-card px-4 py-1.5 text-sm text-foreground hover:bg-muted">
    Export CSV
   </summary>
   <div className="absolute right-0 z-10 mt-2 w-44 rounded-xl border border-border bg-card p-1 shadow-lg">
    {items.map((i) => (
     <a key={i.type} href={`${exportBase}&type=${i.type}`} className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">
      {i.label}
     </a>
    ))}
   </div>
  </details>
 );
}

export function LocationComparison({ byLocation }: { byLocation: { name: string; revenue: number; orders: number }[] }) {
 return (
  <div className="mt-10">
   <h2 className="text-2xl font-semibold tracking-tight">Revenue by location</h2>
   {byLocation.length === 0 ? (
    <div className="mt-4">
     <EmptyState
      icon={<NavIcon name="grid" />}
      title="No location data yet"
      description="Revenue by location will show here once orders come in."
     />
    </div>
   ) : (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
     <table className="w-full text-sm">
      <thead><tr className="text-left text-muted-foreground"><th className="py-2 px-4">Location</th><th className="py-2 px-4">Revenue</th><th className="py-2 px-4">Orders</th></tr></thead>
      <tbody>
       {byLocation.map((l) => (
        <tr key={l.name} className="border-t border-border">
         <td className="py-2 px-4">{l.name}</td>
         <td className="py-2 px-4">₦{l.revenue.toFixed(2)}</td>
         <td className="py-2 px-4">{l.orders}</td>
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   )}
  </div>
 );
}
