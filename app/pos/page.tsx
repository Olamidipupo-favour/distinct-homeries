"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button, Input } from "@/components/ui";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";

type Order = { id: string; order_number: string; total: number; discount: number; payment_status: string; status: string; customer_name: string | null };

export default function PosPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [method, setMethod] = useState("cash");
  const [amount, setAmount] = useState("");
  const [tendered, setTendered] = useState("");
  const [reference, setReference] = useState("");
  const [promo, setPromo] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [filterUnpaid, setFilterUnpaid] = useState(false);
  const [searchId, setSearchId] = useState("");

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id ?? null);
    if (user?.id) {
      const { data: prof } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
      setRole(prof?.role ?? null);
    }
    const { data } = await supabase
      .from("orders")
      .select("id,order_number,total,discount,payment_status,status,customer_name")
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(50);
    setOrders((data ?? []) as Order[]);
  }

  useEffect(() => { load(); }, []);
useEffect(() => {
 const supabase = createClient();
 const channel = supabase.channel("pos-orders").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => { load(); }).subscribe();
 return () => { supabase.removeChannel(channel); };
}, []);

  async function applyPromo() {
    if (!selected || !promo.trim()) return;
    const supabase = createClient();
    const { data: p } = await supabase
      .from("promo_codes")
      .select("*")
      .eq("code", promo.trim())
      .eq("active", true)
      .single();
    if (!p) { setMsg("Invalid or inactive promo code."); return; }
    if (p.expires_at && new Date(p.expires_at) < new Date()) { setMsg("Promo expired."); return; }
    if (p.max_uses && p.used_count >= p.max_uses) { setMsg("Promo usage limit reached."); return; }
    const total = Number(selected.total);
    const discount = p.discount_type === "percent" ? total * (Number(p.discount_value) / 100) : Number(p.discount_value);
    await supabase.from("orders").update({ discount }).eq("id", selected.id);
    await supabase.from("promo_codes").update({ used_count: (p.used_count ?? 0) + 1 }).eq("id", p.id);
    setMsg(`Promo applied: -₦${discount.toFixed(2)}`);
    await load();
    const updated = orders.find((o) => o.id === selected.id);
    if (updated) setSelected({ ...updated, discount });
  }

  async function pay() {
    if (!selected) return;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) { setMsg("Enter a valid amount."); return; }
    const supabase = createClient();
    const remaining = Number(selected.total) - Number(selected.discount ?? 0);
    // compute paid so far
    const { data: pays } = await supabase.from("payments").select("amount").eq("order_id", selected.id);
    const paidSoFar = (pays ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
    const remainingAmt = remaining - paidSoFar;
    if (method !== "cash" && amt > remainingAmt + 0.001) { setMsg("Amount exceeds remaining balance."); return; }
    if (method === "cash" && amt < remainingAmt) { setMsg("Cash amount must cover remaining balance (change calculated)."); return; }

    // For flutterwave: create payment link via API route
    if (method === "flutterwave") {
      const linkRes = await fetch("/api/flutterwave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tx_ref: selected.order_number,
          amount: remainingAmt,
          currency: "NGN",
          redirect_url: window.location.origin,
          customer: {},
          meta: { order_id: selected.id },
        }),
      });
      const linkData = await linkRes.json();
      if (!linkRes.ok || !linkData.link) { setMsg(linkData.error ?? "Flutterwave link failed."); return; }
      setReference(linkData.link);
      setMsg("Flutterwave payment link generated. Complete payment on Flutterwave.");
      setAmount("");
      setTendered("");
      setReference("");
      return;
    }

    const { error } = await supabase.from("payments").insert({
      order_id: selected.id,
      method,
      amount: amt,
      cashier_id: userId,
      status: "completed",
      reference: reference.trim() || null,
    });
    if (error) { setMsg(error.message); return; }

    // recompute payment status
    const { data: pays2 } = await supabase.from("payments").select("amount").eq("order_id", selected.id);
    const paid2 = (pays2 ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
    const total = remaining;
    let status = "unpaid";
    if (paid2 >= total - 0.001) status = "paid";
    else if (paid2 > 0) status = "partial";
    await supabase.from("orders").update({ payment_status: status }).eq("id", selected.id);

    const change = method === "cash" ? Number(tendered || amount) - remainingAmt : 0;
    setMsg(`Payment recorded. ${change > 0 ? `Change: ₦${change.toFixed(2)}` : ""}`);
    setAmount("");
    setTendered("");
    setReference("");
    await load();
  }

  async function refund(order: Order) {
    const reason = prompt("Refund reason (≤100 chars):");
    if (!reason || reason.length > 100) { setMsg("Reason required (≤100 chars)."); return; }
    const amtStr = prompt("Refund amount:");
    const amt = Number(amtStr);
    if (!Number.isFinite(amt) || amt <= 0) { setMsg("Invalid amount."); return; }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    // manager check via role
    const { data: prof } = await supabase.from("user_profiles").select("role").eq("id", user?.id).single();
    if (!prof || !["owner", "manager"].includes(prof.role)) { setMsg("Manager approval required."); return; }
    const { data: pays } = await supabase.from("payments").select("method").eq("order_id", order.id).limit(1);
    const method = pays?.[0]?.method ?? "cash";
    const { error } = await supabase.from("payments").insert({
      order_id: order.id,
      method,
      amount: -amt,
      cashier_id: user?.id,
      status: "refunded",
      reference: reason,
    });
    if (error) { setMsg(error.message); return; }
    // recompute status
    const { data: pays2 } = await supabase.from("payments").select("amount").eq("order_id", order.id);
    const paid2 = (pays2 ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
    const total = Number(order.total) - Number(order.discount ?? 0);
    let status = "unpaid";
    if (paid2 >= total - 0.001) status = "paid";
    else if (paid2 > 0) status = "partial";
    await supabase.from("orders").update({ payment_status: status }).eq("id", order.id);
    setMsg("Refund recorded.");
    await load();
  }

  return (
    <DashboardShell>
      <main className="min-h-screen bg-background px-6 py-10 text-foreground">
        <div className="mx-auto max-w-6xl">
        <h1 className="mt-3 text-[32px] font-normal">POS</h1>
        {msg ? <p className="mt-2 text-sm text-muted-foreground">{msg}</p> : null}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h2 className="text-[20px] font-normal">Orders</h2>
            <div className="mt-4 flex gap-2">
              <Input placeholder="Filter by order id/number" value={searchId} onChange={(e) => setSearchId(e.target.value)} className="flex-1" />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={filterUnpaid} onChange={(e) => setFilterUnpaid(e.target.checked)} />
                Unpaid only
              </label>
            </div>
            <div className="mt-4 space-y-2">
              {orders.filter((o) => {
                if (filterUnpaid && o.payment_status === "paid") return false;
                if (searchId.trim() && !o.order_number.toLowerCase().includes(searchId.trim().toLowerCase()) && !o.id.includes(searchId.trim())) return false;
                return true;
              }).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelected(o)}
                  className={`w-full rounded border p-3 text-left text-sm ${selected?.id === o.id ? "border-brand bg-brand/10" : "border-border bg-card"}`}
                >
                  {o.order_number} — {o.customer_name ?? "Guest"} — ₦{Number(o.total).toFixed(2)} — {o.payment_status}
                </button>
              ))}
              {orders.length === 0 ? <p className="text-sm text-muted-foreground">No orders.</p> : null}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-[20px] font-normal">Payment</h2>
            {selected ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-muted-foreground">Order: {selected.order_number}</p>
                <p className="text-sm">Total: ₦{Number(selected.total).toFixed(2)} · Discount: ₦{Number(selected.discount ?? 0).toFixed(2)}</p>
                <div className="flex gap-2">
                  <Input placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value)} />
                  <Button size="sm" variant="secondary" onClick={applyPromo}>Apply</Button>
                </div>
                <select className="w-full rounded-lg border border-border px-3 py-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="mobile">Mobile</option>
                  <option value="flutterwave">Flutterwave</option>
                </select>
                <Input label="Amount" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                {method === "cash" ? (
                  <Input label="Tendered (cash)" type="number" min="0.01" step="0.01" value={tendered} onChange={(e) => setTendered(e.target.value)} />
                ) : (
                  <Input label="Reference" value={reference} onChange={(e) => setReference(e.target.value)} />
                )}
                <Button onClick={pay} disabled={selected.status === "cancelled"}>Record payment</Button>
                {role === "owner" || role === "manager" ? (
                  <Button variant="ghost" size="sm" onClick={() => refund(selected)}>Refund (manager)</Button>
                ) : null}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">Select an order.</p>
            )}
          </Card>
        </div>
      </div>
    </main>
    </DashboardShell>
  );
}
