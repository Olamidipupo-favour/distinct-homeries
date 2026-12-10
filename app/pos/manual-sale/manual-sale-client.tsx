"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Input, Select, Button } from "@/components/ui";

type MenuItem = { id: string; name: string; price: number };

export function ManualSaleClient() {
 const [items, setItems] = useState<MenuItem[]>([]);
 const [itemId, setItemId] = useState("");
 const [qty, setQty] = useState("1");
 const [price, setPrice] = useState("");
 const [timestamp, setTimestamp] = useState(new Date().toISOString().slice(0, 16));
 const [msg, setMsg] = useState<string | null>(null);
 const [saving, setSaving] = useState(false);

 useEffect(() => {
 (async () => {
 const supabase = createClient();
 const [{ data: menu }, { data: { user } }] = await Promise.all([
  supabase.from("menu_items").select("id,name,price").eq("available", true),
  supabase.auth.getUser(),
 ]);
 setItems((menu ?? []) as MenuItem[]);
 })();
 }, []);

 const selected = items.find((i) => i.id === itemId) ?? null;
 const effectivePrice = price !== "" ? Number(price) : selected?.price ?? 0;

 async function submit(e: React.FormEvent) {
 e.preventDefault();
 setMsg(null);
 if (!selected) { setMsg("Select an item."); return; }
 const q = Number(qty);
 if (!Number.isFinite(q) || q < 1) { setMsg("Quantity must be at least 1."); return; }
 if (!Number.isFinite(effectivePrice) || effectivePrice < 0) { setMsg("Price must be a valid number >= 0."); return; }
 setSaving(true);
 try {
 const supabase = createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) { setMsg("Not signed in."); setSaving(false); return; }
 const { data: orders } = await supabase.from("orders").select("order_number");
 let maxSeq = 0;
 for (const o of orders ?? []) {
 const m = /DH-[^-]+-(\d+)$/.exec(o.order_number ?? "");
 if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
 }
 const orderNumber = `DH-OFF-${String(maxSeq + 1).padStart(3, "0")}`;
 const total = q * effectivePrice;
 const { data: loc } = await supabase.from("locations").select("id,receipt_mode").limit(1).maybeSingle();
 const { data: insertedOrder } = await supabase
 .from("orders")
 .insert({
 location_id: loc?.id ?? null,
 status: "picked_up",
 total,
 tax: 0,
 discount: 0,
 payment_status: "paid",
 order_number: orderNumber,
 created_at: new Date(timestamp).toISOString(),
 })
 .select()
 .single();
 if (!insertedOrder) { setMsg("Order insert failed."); setSaving(false); return; }
 const { error: payErr } = await supabase.from("payments").insert({
 order_id: insertedOrder.id,
 method: "cash",
 amount: total,
 cashier_id: user.id,
 status: "completed",
 });
 if (payErr) { setMsg(payErr.message); setSaving(false); return; }
 const { error: entryErr } = await supabase.from("manual_entries").insert({
 location_id: loc?.id ?? null,
 type: "cash_sale",
 data: { item_id: selected.id, item_name: selected.name, qty: q, unit_price: effectivePrice, total, timestamp, cashier: user.user_metadata?.full_name ?? user.email ?? null },
 entered_by: user.id,
 approved_by: user.id,
 });
 if (entryErr) { setMsg(entryErr.message); setSaving(false); return; }
 if (loc?.receipt_mode && (loc.receipt_mode.includes("print") || loc.receipt_mode.includes("both"))) {
 setTimeout(() => window.print(), 500);
 }
 setMsg("Cash sale recorded.");
 setQty("1");
 setPrice("");
 setSaving(false);
 } catch (e: any) {
 setMsg(e?.message ?? "Failed.");
 setSaving(false);
 }
 }

 return (
 <div className="mx-auto max-w-2xl px-6 py-10">
  <h1 className="text-[32px] font-normal">Manual sale</h1>
  <p className="mt-2 text-sm text-muted-foreground">Record a cash sale without the POS flow.</p>
  <div className="mt-8 max-w-md">
 <Card className="p-5">
 <h2 className="text-[20px] font-normal">Manual cash sale</h2>
 <form onSubmit={submit} className="mt-4 space-y-4">
 <Select label="Item" value={itemId} onChange={(e) => { setItemId(e.target.value); const it = items.find((i) => i.id === e.target.value); if (it && price === "") setPrice(String(it.price)); }}>
 <option value="">Select an item</option>
 {items.map((i) => <option key={i.id} value={i.id}>{i.name} — ₦{i.price}</option>)}
 </Select>
 <Input label="Quantity" type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
 <Input label="Price (override, default from menu)" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
 <Input label="Timestamp (ISO)" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
 <Button type="submit" disabled={saving}>Submit</Button>
 </form>
 {msg ? <p className="mt-3 text-sm text-muted-foreground">{msg}</p> : null}
 </Card>
 </div>
 </div>
 );
}
