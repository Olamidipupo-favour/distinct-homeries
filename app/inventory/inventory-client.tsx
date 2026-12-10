"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input, Select } from "@/components/ui";
import { Modal } from "@/components/modal";
import { toast } from "@/lib/toast";
import { notifyLowStock } from "@/lib/push-triggers";

type Ingredient = { id: string; name: string; unit: string; stock: number; low_stock_threshold: number; location_id: string | null };
type Movement = { id: string; type: string; data: unknown; created_at: string; entered_by: string | null };

const reasons = [
  { value: "count", label: "Count" },
  { value: "delivery", label: "Delivery" },
  { value: "waste", label: "Waste" },
  { value: "spoilage", label: "Spoilage" },
  { value: "other", label: "Other" },
];

function status(i: Ingredient) {
  if (Number(i.stock) <= 0) return "out";
  if (Number(i.stock) < Number(i.low_stock_threshold)) return "low";
  return "ok";
}

export function InventoryClient({ ingredients: initial, movements: initialMovements, userId }: { ingredients: Ingredient[]; movements: Movement[]; userId: string }) {
  const [ingredients, setIngredients] = useState(initial);
  const [movements, setMovements] = useState(initialMovements);
  const [ingredientId, setIngredientId] = useState(initial[0]?.id ?? "");
  const [action, setAction] = useState<"add" | "remove" | "set">("add");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("count");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("kg");
  const [newStock, setNewStock] = useState("0");
  const [newThreshold, setNewThreshold] = useState("5");
  const [addSaving, setAddSaving] = useState(false);

  const low = useMemo(() => ingredients.filter((i) => status(i) !== "ok"), [ingredients]);

  useEffect(() => {
    (async () => {
      for (const i of low) await notifyLowStock(i);
    })();
  }, [low]);
  const selected = ingredients.find((i) => i.id === ingredientId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) { setMsg("Select an ingredient."); return; }
    const amount = Number(qty);
    if (!Number.isFinite(amount) || amount <= 0) { setMsg("Enter a quantity greater than 0."); return; }
    // owner/manager perform removals directly; large removals are logged in manual_entries for audit
    setSaving(true); setMsg(null);
    const before = Number(selected.stock);
    const after = action === "add" ? before + amount : action === "remove" ? before - amount : amount;
    if (after < 0) { setSaving(false); setMsg("Stock cannot go negative without manager override."); return; }

    const supabase = createClient();
    const { error: upErr } = await supabase.from("ingredients").update({ stock: after }).eq("id", selected.id);
    if (upErr) { setSaving(false); setMsg(upErr.message); return; }

    const entry = {
      location_id: selected.location_id,
      type: "inventory_adj",
      data: { ingredient_id: selected.id, ingredient_name: selected.name, before, after, delta: after - before, action, reason, note, unit: selected.unit },
      entered_by: userId,
      approved_by: userId,
    };
    const { data: inserted } = await supabase.from("manual_entries").insert(entry).select("id,type,data,created_at,entered_by").single();

    setIngredients((rows) => rows.map((r) => r.id === selected.id ? { ...r, stock: after } : r));
    if (inserted) setMovements((m) => [inserted as Movement, ...m].slice(0, 20));
    setQty(""); setNote(""); setMsg("Stock updated.");
    setSaving(false);
  }

  async function addIngredient(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) { toast("Name is required."); return; }
    const stock = Number(newStock);
    const threshold = Number(newThreshold);
    if (!Number.isFinite(stock) || stock < 0) { toast("Stock must be >= 0."); return; }
    if (!Number.isFinite(threshold) || threshold < 0) { toast("Threshold must be >= 0."); return; }
    setAddSaving(true);
    const supabase = createClient();
    const { data: loc } = await supabase.from("locations").select("id").limit(1).maybeSingle();
    const { data, error } = await supabase.from("ingredients").insert({
      name: newName.trim(),
      unit: newUnit.trim() || "unit",
      stock,
      low_stock_threshold: threshold,
      location_id: loc?.id ?? null,
    }).select("id,name,unit,stock,low_stock_threshold,location_id").single();
    setAddSaving(false);
    if (error) { toast(error.message); return; }
    if (data) setIngredients((rows) => [...rows, data as Ingredient]);
    setNewName(""); setNewUnit("kg"); setNewStock("0"); setNewThreshold("5");
    setAddOpen(false);
    toast("Ingredient added.");
  }

  return (
    <>
    <div className="mt-8 space-y-8">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{ingredients.length} ingredient{ingredients.length === 1 ? "" : "s"}</p>
        <Button size="sm" onClick={() => setAddOpen(true)}><span aria-hidden="true" className="mr-1 text-base leading-none">+</span>Add ingredient</Button>
      </div>
      {low.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-[20px] font-normal">Low stock alerts</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {low.map((i) => (
              <button key={i.id} type="button" onClick={() => setIngredientId(i.id)} className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs text-brand">
                {i.name}: {i.stock} {i.unit}
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="p-5">
          <h2 className="text-[20px] font-normal">Current stock</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="py-3 pr-4 font-normal">Item</th>
                  <th className="py-3 pr-4 font-normal">Qty</th>
                  <th className="py-3 pr-4 font-normal">Unit</th>
                  <th className="py-3 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((i) => {
                  const s = status(i);
                  return (
                    <tr key={i.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4 text-foreground">{i.name}</td>
                      <td className="py-3 pr-4">{i.stock}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{i.unit}</td>
                      <td className="py-3">
                        <span className={s === "ok" ? "text-foreground" : "text-brand"}>{s}</span>
                      </td>
                    </tr>
                  );
                })}
                {ingredients.length === 0 ? <tr><td className="py-4 text-muted-foreground" colSpan={4}>No ingredients yet.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[20px] font-normal">Manual adjustment</h2>
          <form onSubmit={submit} className="mt-4 space-y-4">
            <Select label="Ingredient" value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
              {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </Select>
            <Select label="Action" value={action} onChange={(e) => setAction(e.target.value as "add" | "remove" | "set")}>
              <option value="add">Add</option>
              <option value="remove">Remove</option>
              <option value="set">Set</option>
            </Select>
            <Input label={`Quantity${selected ? ` (${selected.unit})` : ""}`} type="number" min="0" step="0.001" value={qty} onChange={(e) => setQty(e.target.value)} required />
            <Select label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {reasons.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
            <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            {msg ? <p className="text-sm text-muted-foreground">{msg}</p> : null}
            <Button type="submit" disabled={saving || !ingredientId}>{saving ? "Saving..." : "Save adjustment"}</Button>
          </form>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-[20px] font-normal">Recent movements</h2>
        <div className="mt-4 space-y-3">
          {movements.map((m) => (
            <div key={m.id} className="flex flex-col gap-1 border-b border-border pb-3 text-sm last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-foreground">{String((m.data as Record<string, unknown>)?.ingredient_name ?? (m.data as Record<string, unknown>)?.ingredient_id ?? "Ingredient")} — {String((m.data as Record<string, unknown>)?.action ?? (m.data as Record<string, unknown>)?.reason ?? "adjustment")}</p>
                <p className="text-muted-foreground">{String((m.data as Record<string, unknown>)?.before)} → {String((m.data as Record<string, unknown>)?.after)} {String((m.data as Record<string, unknown>)?.unit ?? "")} ({String((m.data as Record<string, unknown>)?.reason ?? "n/a")})</p>
              </div>
              <p className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString()}</p>
            </div>
          ))}
          {movements.length === 0 ? <p className="text-sm text-muted-foreground">No movements yet.</p> : null}
        </div>
      </Card>
    </div>

    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ingredient">
      <form onSubmit={addIngredient} className="space-y-4">
        <Input label="Name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
        <Input label="Unit" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="kg, L, pcs" />
        <Input label="Initial stock" type="number" min="0" step="0.001" value={newStock} onChange={(e) => setNewStock(e.target.value)} />
        <Input label="Low stock threshold" type="number" min="0" step="0.001" value={newThreshold} onChange={(e) => setNewThreshold(e.target.value)} />
        <div className="flex gap-3">
          <Button type="submit" disabled={addSaving}>{addSaving ? "Saving..." : "Add"}</Button>
          <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
        </div>
      </form>
    </Modal>
    </>
  );
}
