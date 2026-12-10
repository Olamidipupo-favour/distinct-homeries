"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button } from "@/components/ui";

type Order = { id: string; order_number: string; status: string; total: number; customer_name: string | null; picked_up_at: string | null; table_id: string | null; override_reason: string | null; location_id: string | null; customer_id: string | null };
type ItemRow = { id: string; quantity: number; menu_items: { name: string } | null };

export default function PickupVerifyPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [showOverride, setShowOverride] = useState(false);
  const [pin, setPin] = useState("");

  async function lookup() {
    setError(null);
    setOrder(null);
    setItems([]);
    if (!orderNumber.trim()) { setError("Order number is required."); return; }
    const supabase = createClient();
    const { data: o } = await supabase.from("orders").select("id,order_number,status,total,customer_name,picked_up_at,table_id,override_reason,location_id,customer_id").eq("order_number", orderNumber.trim()).single();
    if (!o) { setError("Order not found"); return; }
    setOrder(o as Order);
    if (o.status !== "ready") { setError(`Order not ready yet (status: ${o.status})`); return; }
    // name match check
    if (!o.customer_name || o.customer_name.trim().toLowerCase() !== name.trim().toLowerCase()) {
      setError("Name doesn't match. Try again.");
      setAttempts((a) => a + 1);
      if (attempts + 1 >= 3) setShowOverride(true);
      return;
    }
    // success
    const { data: { user } } = await supabase.auth.getUser();
    const { error: rpcErr } = await supabase.rpc("record_pickup_success", { p_order_id: o.id, p_user_id: user?.id ?? null });
    if (rpcErr) { setError(rpcErr.message); return; }
    // load receipt items
    const { data: its } = await supabase.from("order_items").select("id,quantity,menu_items(name)").eq("order_id", o.id);
    setItems((its ?? []) as unknown as ItemRow[]);
  }

  async function override() {
    if (!order) return;
    const res = await fetch("/api/pickup/override", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, pin }),
    });
    if (!res.ok) { setError("Invalid PIN."); return; }
    const { data: its } = await createClient().from("order_items").select("id,quantity,menu_items(name)").eq("order_id", order.id);
    setItems((its ?? []) as unknown as ItemRow[]);
    setOrder((o) => o ? { ...o, status: "picked_up", override_reason: "manager_override" } : o);
    setShowOverride(false);
  }

  useEffect(() => {
    if (order?.status !== "picked_up") return;
    (async () => {
      const supabase = createClient();
      const { data: loc } = await supabase.from("locations").select("receipt_mode").eq("id", order.location_id).single();
      if (order.customer_id) {
        fetch("/api/receipt/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id }) }).catch(() => {});
      }
      if (loc?.receipt_mode && (loc.receipt_mode.includes("print") || loc.receipt_mode.includes("both"))) {
        window.location.href = `/receipt/${order.id}?autoprint=1`;
      }
    })();
  }, [order?.status]);

  if (order && order.status === "picked_up") {
    return (
      <main className="min-h-screen bg-background px-6 py-12 text-foreground">
        <div className="mx-auto max-w-2xl">
          <Card className="p-6">
            <h1 className="text-[28px] font-normal">Order picked up!</h1>
            <p className="mt-2 text-sm text-muted-foreground">Order # {order.order_number}</p>
            <p className="mt-2 text-sm">Table: {order.table_id ?? "—"}</p>
            <ul className="mt-4 space-y-1">
              {items.map((i) => <li key={i.id} className="text-sm text-foreground">{i.quantity} × {i.menu_items?.name ?? "?"}</li>)}
            </ul>
            <p className="mt-2 text-sm">Total: ₦{Number(order.total).toFixed(2)}</p>
            {order.picked_up_at ? <p className="mt-2 text-sm text-muted-foreground">Picked up at: {new Date(order.picked_up_at).toLocaleString()}</p> : null}
            {order.override_reason ? <p className="mt-1 text-sm text-muted-foreground">Override: {order.override_reason}</p> : null}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button onClick={() => window.print()}>Print receipt</Button>
              <Button variant="secondary" onClick={() => { const a = document.createElement("a"); a.href = "mailto:?subject=Receipt"; a.click(); }}>Email receipt</Button>
              <Button variant="ghost" onClick={() => setOrder(null)}>Skip</Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-md">
        <p className="text-sm text-muted-foreground">Distinct Homeries</p>
        <h1 className="mt-3 text-[28px] font-normal">Pickup verification</h1>
        <div className="mt-6 space-y-4">
          <input className="w-full rounded-lg border border-border px-3 py-1 text-sm" placeholder="Order number" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
          <input className="w-full rounded-lg border border-border px-3 py-1 text-sm" placeholder="Customer name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button onClick={lookup} disabled={showOverride}>Verify</Button>
          {showOverride ? (
            <>
              <p className="text-sm text-muted-foreground">Too many failed attempts.</p>
              <input className="w-full rounded-lg border border-border px-3 py-1 text-sm" placeholder="Manager PIN (1234)" value={pin} onChange={(e) => setPin(e.target.value)} />
              <Button onClick={override}>Request manager override</Button>
            </>
          ) : null}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
      </div>
    </main>
  );
}
