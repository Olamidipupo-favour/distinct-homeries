"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Input, Select, Button } from "@/components/ui";

type MenuItem = { id: string; name: string; price: number };
type Line = { itemId: string; qty: string };

export function ManualSaleClient() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [lines, setLines] = useState<Line[]>([{ itemId: "", qty: "1" }]);
  const [timestamp, setTimestamp] = useState(new Date().toISOString().slice(0, 16));
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: menu } = await supabase.from("menu_items").select("id,name,price").eq("available", true);
      setItems((menu ?? []) as MenuItem[]);
    })();
  }, []);

  function addLine() { setLines((l) => [...l, { itemId: "", qty: "1" }]); }
  function removeLine(i: number) { setLines((l) => l.filter((_, idx) => idx !== i)); }
  function updateLine(i: number, patch: Partial<Line>) { setLines((l) => l.map((x, idx) => idx === i ? { ...x, ...patch } : x)); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setReceiptOrderId(null);
    const valid = lines.filter((l) => l.itemId);
    if (!valid.length) { setMsg("Select at least one item."); return; }
    for (const l of valid) {
      const q = Number(l.qty);
      if (!Number.isFinite(q) || q < 1) { setMsg("Quantity must be at least 1."); return; }
    }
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
      let total = 0;
      const resolved = valid.map((l) => {
        const it = items.find((i) => i.id === l.itemId)!;
        const q = Number(l.qty);
        total += q * it.price;
        return { item: it, qty: q };
      });
      const { data: loc } = await supabase.from("locations").select("id,receipt_mode").limit(1).maybeSingle();
      const { data: insertedOrder } = await supabase
        .from("orders")
        .insert({ location_id: loc?.id ?? null, status: "picked_up", total, tax: 0, discount: 0, payment_status: "paid", order_number: orderNumber, created_at: new Date(timestamp).toISOString() })
        .select()
        .single();
      if (!insertedOrder) { setMsg("Order insert failed."); setSaving(false); return; }
      for (const r of resolved) {
        await supabase.from("order_items").insert({ order_id: insertedOrder.id, menu_item_id: r.item.id, quantity: r.qty, unit_price: r.item.price, modifiers: {} });
      }
      await supabase.from("payments").insert({ order_id: insertedOrder.id, method: "cash", amount: total, cashier_id: user.id, status: "completed" });
      await supabase.from("manual_entries").insert({ location_id: loc?.id ?? null, type: "cash_sale", data: { items: resolved.map((r) => ({ item_id: r.item.id, name: r.item.name, qty: r.qty, unit_price: r.item.price })), total, timestamp, cashier: user.user_metadata?.full_name ?? user.email ?? null }, entered_by: user.id, approved_by: user.id });
      setReceiptOrderId(insertedOrder.id);
      setMsg("Cash sale recorded.");
      setLines([{ itemId: "", qty: "1" }]);
      setSaving(false);
    } catch (e: any) {
      setMsg(e?.message ?? "Failed.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-[32px] font-normal">Manual sale</h1>
      <p className="mt-2 text-sm text-muted-foreground">Record a cash sale without the POS flow. Combine multiple meal items.</p>
      <div className="mt-8 max-w-md">
        <Card className="p-5">
          <h2 className="text-[20px] font-normal">Manual cash sale</h2>
          <form onSubmit={submit} className="mt-4 space-y-4">
            {lines.map((line, i) => (
              <div key={i} className="flex gap-2">
                <Select className="flex-1" value={line.itemId} onChange={(e) => updateLine(i, { itemId: e.target.value })}>
                  <option value="">Select an item</option>
                  {items.map((it) => <option key={it.id} value={it.id}>{it.name} — ₦{it.price}</option>)}
                </Select>
                <Input className="w-20" type="number" min={1} value={line.qty} onChange={(e) => updateLine(i, { qty: e.target.value })} />
                {lines.length > 1 && <Button type="button" onClick={() => removeLine(i)}>×</Button>}
              </div>
            ))}
            <Button type="button" onClick={addLine}>Add item</Button>
            <Input label="Timestamp (ISO)" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
            <Button type="submit" disabled={saving}>Submit</Button>
          </form>
          {msg ? <p className="mt-3 text-sm text-muted-foreground">{msg}</p> : null}
          {receiptOrderId ? (
            <a href={`/receipt/${receiptOrderId}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
              <Button variant="secondary">Print receipt</Button>
            </a>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
