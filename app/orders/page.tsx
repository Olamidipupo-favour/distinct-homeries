"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button, Select } from "@/components/ui";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Order = {
  id: string;
  order_number: string;
  status: string;
  total: number;
  discount?: number;
  customer_name: string | null;
  phone: string | null;
  created_at: string;
  payment_status?: string;
};

type OrderItem = { id: string; menu_item_id: string; quantity: number; unit_price: number; menu_items?: { name?: string; image_url?: string } | { name?: string; image_url?: string }[] };

export default function OrdersPage() {
  const [orderParam, setOrderParam] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
const [myOrders, setMyOrders] = useState<unknown[]>([]);
const [page, setPage] = useState(1);
const [statusFilter, setStatusFilter] = useState("all");
const [isManager, setIsManager] = useState(false);
const [cancelOpen, setCancelOpen] = useState(false);
const [cancelling, setCancelling] = useState(false);

  async function track(num: string) {
    if (!num.trim()) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/orders/track?number=${encodeURIComponent(num.trim())}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.order) { setError("Order not found."); setLoading(false); return; }
    setOrder(data.order as Order);
    setItems((data.items ?? []) as OrderItem[]);
    setLoading(false);
  }

  useEffect(() => {
  // eslint-disable-next-line react-hooks/set-state-in-effect
    if (orderParam) track(orderParam);
  }, [orderParam]);

  useEffect(() => {
    if (!order?.id) return;
    const supabase = createClient();
    const channel = supabase.channel(`order-track-${order.id}`).on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${order.id}` }, (payload: { new: unknown }) => {
      setOrder((prev) => prev ? { ...prev, status: (payload.new as { status?: string })?.status ?? prev.status } : prev);
    }).subscribe();
    // polling fallback (works for guests where realtime/RLS may not)
    const timer = setInterval(async () => {
      if (!order?.order_number) return;
      const res = await fetch(`/api/orders/track?number=${encodeURIComponent(order.order_number)}`);
      const data = await res.json().catch(() => ({}));
      if (data?.order?.status) setOrder((prev) => prev ? { ...prev, status: data.order.status } : prev);
    }, 10000);
    return () => { supabase.removeChannel(channel); clearInterval(timer); };
  }, [order?.id, order?.order_number]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const o = params.get("order");
    const status = params.get("status");
    const txRef = params.get("tx_ref");
  // eslint-disable-next-line react-hooks/set-state-in-effect
    if (o) setOrderParam(o);
    if (o && status === "completed" && txRef) {
      fetch("/api/payments/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_number: o, tx_ref: txRef }),
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: prof } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
      setIsManager(["owner","manager"].includes(prof?.role ?? ""));
      const { data } = await supabase.from("orders").select("id,order_number,status,total,customer_name,phone,created_at,payment_status").eq("customer_id", user.id).order("created_at", { ascending: false });
      setMyOrders((data ?? []) as unknown[]);
    })();
  }, []);

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-2xl">
        <h1 className="mt-3 text-[32px] font-normal">Track order</h1>
        <div className="mt-6 flex gap-2">
          <input
            className="flex-1 rounded-lg border border-border px-3 py-1 text-sm"
            placeholder="Order number (e.g. DH-UNI-001)"
            defaultValue={orderParam ?? ""}
            onKeyDown={(e) => { if (e.key === "Enter") track((e.target as HTMLInputElement).value); }}
          />
          <Button size="sm" onClick={() => track((document.querySelector<HTMLInputElement>('input[placeholder^="Order number"]') as HTMLInputElement)?.value ?? "")}>Track</Button>
        </div>
        {myOrders.length > 0 && !order ? (
          <div className="mt-8">
            <p className="text-sm font-medium text-foreground">Your orders</p>
            <div className="mt-3 flex items-center gap-3">
              <Select label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="all">All</option>
                {["placed","accepted","in_prep","ready","picked_up","cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Pagination page={page} totalPages={pageCount(myOrders.length, 10)} onPage={setPage} />
            </div>
            <div className="mt-3 space-y-2">
              {paginate((myOrders as Array<Record<string, string | number | null>>).filter((o: Record<string, string | number | null | undefined>) => statusFilter === "all" || o.status === statusFilter), page, 10).map((o: Record<string, string | number | null | undefined>) => (
                <button key={o.id} type="button" className="w-full rounded-lg border border-border p-3 text-left text-sm" onClick={() => { if (((order as unknown) as { order_number?: string })?.order_number === String(o.order_number)) { setOrder(null); setOrderParam(null); } else { track(String(o.order_number)); } }}>
                  <p className="text-foreground">{o.order_number}</p>
                  <p className="text-xs text-muted-foreground">₦{Number(o.total).toFixed(2)} — {new Date(String(o.created_at)).toLocaleString()} — status: {o.status}</p>
                  {o.payment_status === "paid" ? <a href={`/receipt/${o.id}`} className="text-xs text-brand underline underline-offset-4">View receipt</a> : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {order ? (
          <div className="mt-4">
            <Button size="sm" variant="secondary" onClick={() => { setOrder(null); setOrderParam(null); }}>Back to orders</Button>
          </div>
        ) : null}
        {loading ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> : null}
        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        {order ? (
          <Card className="mt-6 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Order number</p>
                <p className="text-xl font-semibold text-foreground">{order.order_number}</p>
              </div>
              <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand capitalize">{order.status}</span>
            </div>
            <div className="mt-4 flex items-center gap-1">
              {["placed","accepted","in_prep","ready","picked_up"].map((s, i, arr) => (
                <div key={s} className="relative flex flex-1 flex-col items-center gap-1">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm ${arr.indexOf(order.status) >= i ? "bg-brand text-white" : "bg-muted text-muted-foreground"}`}>
                    {arr.indexOf(order.status) >= i ? "✓" : i + 1}
                  </div>
                  <span className="text-[10px] capitalize text-muted-foreground">{s.replace("_"," ")}</span>
                  {i < arr.length - 1 ? <div className={`absolute left-1/2 top-4 h-0.5 w-full ${arr.indexOf(order.status) > i ? "bg-brand" : "bg-muted"}`} /> : null}
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-2 text-sm">
              <p>Total: <span className="font-medium">₦{Number(order.total).toFixed(2)}</span></p>
              <p>Payment: <span className="font-medium capitalize">{order.payment_status ?? "unpaid"}</span></p>
              <p className="text-muted-foreground">Placed: {new Date(order.created_at).toLocaleString()}</p>
              {order.customer_name ? <p className="text-muted-foreground">Customer: {order.customer_name}</p> : null}
            </div>
            {order.status === "placed" || order.status === "accepted" ? (
              <button type="button" onClick={() => setCancelOpen(true)} className="mt-4 block w-full rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600">Cancel order</button>
            ) : null}
            {cancelOpen && order ? (
              <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={() => !cancelling && setCancelOpen(false)}>
                <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow" onClick={(e) => e.stopPropagation()}>
                  <h2 className="text-lg font-medium">Cancel order #{order.order_number}?</h2>
                  <p className="mt-1 text-sm text-muted-foreground">This can’t be undone.</p>
                  <div className="mt-4 flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep order</Button>
                    <Button variant="secondary" disabled={cancelling} onClick={async () => {
                      setCancelling(true);
                      const res = await fetch("/api/orders/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_number: order.order_number }) });
                      const data = await res.json().catch(() => ({}));
                      setCancelling(false);
                      if (!res.ok) { window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: data?.error ?? "Cancel failed" } })); return; }
                      setOrder((prev) => prev ? { ...prev, status: "cancelled" } : prev);
                      setCancelOpen(false);
                    }}>{cancelling ? "Cancelling..." : "Cancel order"}</Button>
                  </div>
                </div>
              </div>
            ) : null}
            {isManager && (order.payment_status === "paid" || order.payment_status === "partial") ? (
              <button type="button" onClick={async () => {
                const amtStr = window.prompt("Refund amount:");
                const amt = Number(amtStr);
                if (!Number.isFinite(amt) || amt <= 0) { window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Invalid amount." } })); return; }
                const reason = window.prompt("Refund reason (≤100 chars):");
                if (!reason || reason.length > 100) { window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Reason required." } })); return; }
                const supabase = createClient();
                const { data: pays } = await supabase.from("payments").select("method").eq("order_id", order.id).limit(1);
                const method = pays?.[0]?.method ?? "cash";
                const { error } = await supabase.from("payments").insert({ order_id: order.id, method, amount: -amt, status: "refunded", reference: reason });
                if (error) { window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: error.message } })); return; }
                const { data: pays2 } = await supabase.from("payments").select("amount").eq("order_id", order.id);
                const paid2 = (pays2 ?? []).reduce((s: number, p: { amount: unknown }) => s + Number(p.amount), 0);
                const total = Number(order.total) - Number(order.discount ?? 0);
                let status = "unpaid";
                if (paid2 >= total - 0.001) status = "paid";
                else if (paid2 > 0) status = "partial";
                await supabase.from("orders").update({ payment_status: status }).eq("id", order.id);
                setOrder((prev) => prev ? { ...prev, payment_status: status } : prev);
                window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Refund recorded." } }));
              }} className="mt-2 block w-full rounded-lg border border-amber-300 px-4 py-2 text-sm text-amber-700">Refund payment</button>
            ) : null}
            <div className="mt-6">
              <p className="text-sm font-medium text-foreground">Items</p>
              <ul className="mt-2 divide-y divide-border">
                {items.map((it) => (
                  <li key={it.id} className="flex items-center gap-3 py-2 text-sm">
                    { (Array.isArray(it.menu_items) ? it.menu_items[0]?.image_url : it.menu_items?.image_url) ? (
                      <img src={Array.isArray(it.menu_items) ? it.menu_items[0]?.image_url : it.menu_items?.image_url} alt={Array.isArray(it.menu_items) ? it.menu_items[0]?.name ?? "menu item" : it.menu_items?.name ?? "menu item"} className="h-10 w-10 rounded object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded bg-muted text-lg">🍽️</div>
                    )}
                    <span className="flex-1">{(Array.isArray(it.menu_items) ? it.menu_items[0]?.name : it.menu_items?.name) ?? it.menu_item_id} × {it.quantity}</span>
                    <span className="text-muted-foreground">₦{(Number(it.unit_price) * it.quantity).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
