"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input, Textarea, Select, Toggle } from "@/components/ui";
import { Modal } from "@/components/modal";
import { toast } from "@/lib/toast";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Item = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  available: boolean;
  prep_time_estimate: number | null;
  image_url: string | null;
  location_id: string | null;
  display_order?: number | null;
};

type Cat = { id: string; name: string; display_order: number; icon: string | null };

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  prep_time_estimate: "10",
  available: true,
  image_url: "",
};

export function MenuAdmin({
  initialItems,
  initialCategories,
  locationId,
}: {
  initialItems: Item[];
  initialCategories: Cat[];
  locationId: string | null;
}) {
  const [items, setItems] = useState(initialItems);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [categories, setCategories] = useState(initialCategories);
  const [editing, setEditing] = useState<Item | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [catName, setCatName] = useState("");
  const [csvRows, setCsvRows] = useState<Array<Record<string, string>>>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [actionOpen, setActionOpen] = useState<{ id: string; top: number; right: number } | null>(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  // close action menu on outside click / scroll
  useEffect(() => {
    if (!actionOpen) return;
    const close = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!el.closest("[data-action-menu]")) setActionOpen(null);
    };
    const onScroll = () => setActionOpen(null);
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", onScroll, true);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("scroll", onScroll, true); };
  }, [actionOpen]);

  const catNames = useMemo(() => categories.map((c) => c.name), [categories]);
  const sortedItems = useMemo(() => [...items].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)), [items]);
  const totalPages = pageCount(sortedItems.length, PER_PAGE);
  const safePage = Math.min(page, totalPages);
  const pageItems = paginate(sortedItems, safePage, PER_PAGE);

  async function handleImageUpload(file: File) {
    if (file.size > 2 * 1024 * 1024) { toast("Image must be 2MB or smaller."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast("Image must be jpeg/png/webp."); return; }
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await supabase.storage.from("menu-images").upload(path, file);
    if (error) { toast(error.message); return; }
    const { data } = supabase.storage.from("menu-images").getPublicUrl(path);
    setForm((f) => ({ ...f, image_url: data.publicUrl }));
    toast("Image uploaded.");
  }

  async function reorder(dragged: string, target: string) {
    if (dragged === target) return;
    const idx = items.findIndex((i) => i.id === dragged);
    const tidx = items.findIndex((i) => i.id === target);
    if (idx < 0 || tidx < 0) return;
    if ((items[idx]?.category ?? null) !== (items[tidx]?.category ?? null)) return;
    const next = [...items];
    const [moved] = next.splice(idx, 1);
    next.splice(tidx, 0, moved);
    const reindexed = next.map((it, i) => ({ ...it, display_order: i }));
    setItems(reindexed);
    for (const it of reindexed) {
      await supabase.from("menu_items").update({ display_order: it.display_order }).eq("id", it.id);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  }

  function openEdit(it: Item) {
    setEditing(it);
    setForm({
      name: it.name,
      description: it.description ?? "",
      price: String(it.price),
      category: it.category ?? "",
      prep_time_estimate: String(it.prep_time_estimate ?? 10),
      available: it.available,
      image_url: it.image_url ?? "",
    });
    setFormOpen(true);
  }

  async function saveItem(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    if (!form.name.trim()) { toast("Name is required."); return; }
    if (!Number.isFinite(price) || price <= 0) { toast("Price must be greater than 0."); return; }
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      category: form.category.trim() || null,
      prep_time_estimate: Number(form.prep_time_estimate) || 10,
      available: form.available,
      image_url: form.image_url.trim() || null,
      location_id: locationId,
    };
    if (editing) {
      const { error } = await supabase.from("menu_items").update(payload).eq("id", editing.id);
      if (error) { toast(error.message); return; }
      setItems((rows) => rows.map((r) => (r.id === editing.id ? { ...r, ...payload } as Item : r)));
      toast("Item updated.");
    } else {
      const { data, error } = await supabase.from("menu_items").insert(payload).select().single();
      if (error) { toast(error.message); return; }
      if (data) setItems((rows) => [data as Item, ...rows]);
      toast("Item created.");
    }
    setFormOpen(false);
    setEditing(null);
  }

  async function toggleAvailable(item: Item) {
    const value = !item.available;
    const { error } = await supabase.from("menu_items").update({ available: value }).eq("id", item.id);
    if (error) { toast(error.message); return; }
    setItems((rows) => rows.map((r) => (r.id === item.id ? { ...r, available: value } : r)));
    toast(value ? "Item resumed." : "Item paused.");
  }

  async function softDelete(item: Item) {
    const { data: hist } = await supabase.from("order_items").select("id").eq("menu_item_id", item.id).limit(1);
    if (hist && hist.length > 0) {
      await supabase.from("menu_items").update({ available: false }).eq("id", item.id);
      setItems((rows) => rows.map((r) => (r.id === item.id ? { ...r, available: false } : r)));
      toast("Item has order history — marked unavailable instead of deleted.");
      return;
    }
    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    if (error) { toast(error.message); return; }
    setItems((rows) => rows.filter((r) => r.id !== item.id));
    toast("Item deleted.");
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    const { data, error } = await supabase
      .from("categories")
      .insert({ name: catName.trim(), location_id: locationId })
      .select()
      .single();
    if (error) { toast(error.message); return; }
    if (data) setCategories((c) => [...c, data as Cat]);
    setCatName("");
    toast("Category added.");
  }

  async function deleteCategory(cat: Cat) {
    await supabase.from("menu_items").update({ category: "Uncategorized" }).eq("category", cat.name);
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    if (error) { toast(error.message); return; }
    setCategories((c) => c.filter((x) => x.id !== cat.id));
    setItems((rows) => rows.map((r) => (r.category === cat.name ? { ...r, category: "Uncategorized" } : r)));
    toast("Category removed.");
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result ?? "");
      const lines = text.split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) return;
      const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const rows: Array<Record<string, string>> = [];
      const errors: string[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",");
        const row: Record<string, string> = {};
        header.forEach((h, idx) => { row[h] = (cols[idx] ?? "").trim(); });
        const errs: string[] = [];
        if (!row.name) errs.push("name required");
        const p = Number(row.price);
        if (!Number.isFinite(p) || p <= 0) errs.push("price must be >0");
        if (row.description && row.description.length > 200) errs.push("description >200");
        if (row.category && row.category.length > 30) errs.push("category >30");
        const pt = row.prep_time_estimate ? Number(row.prep_time_estimate) : 10;
        if (!Number.isFinite(pt) || pt < 1 || pt > 60) errs.push("prep_time 1-60");
        if (errs.length) errors.push(`Row ${i}: ${errs.join(", ")}`);
        rows.push(row);
      }
      setCsvRows(rows);
      setCsvErrors(errors);
    };
    reader.readAsText(file);
  }

  async function importCsv() {
    if (csvErrors.length > 0) { toast("Fix CSV errors before import."); return; }
    const payload = csvRows.map((r) => ({
      name: r.name,
      description: r.description || null,
      price: Number(r.price),
      category: r.category || null,
      available: r.available ? r.available.toLowerCase() !== "false" : true,
      prep_time_estimate: r.prep_time_estimate ? Number(r.prep_time_estimate) : 10,
      location_id: locationId,
    }));
    const { data, error } = await supabase.from("menu_items").insert(payload).select();
    if (error) { toast(error.message); return; }
    if (data) setItems((rows) => [...(data as Item[]), ...rows]);
    setCsvRows([]);
    setCsvErrors([]);
    if (fileRef.current) fileRef.current.value = "";
    setImportOpen(false);
    toast(`Imported ${payload.length} item${payload.length === 1 ? "" : "s"}.`);
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{items.length} item{items.length === 1 ? "" : "s"}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => { setCsvRows([]); setCsvErrors([]); setImportOpen(true); }}>Import CSV</Button>
          <Button size="sm" onClick={openCreate}>
            <span aria-hidden="true" className="mr-1 text-base leading-none">+</span>Add item
          </Button>
        </div>
      </div>

      <Card className="p-0">
        <div className="overflow-x-auto overflow-y-visible">
          <table className="w-full text-left text-sm">
            <thead className="bg-background text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3 font-normal">Item</th>
                <th className="px-4 py-3 font-normal">Category</th>
                <th className="px-4 py-3 font-normal">Price</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((it) => (
                <tr
                  key={it.id}
                  draggable
                  onDragStart={() => setDraggedId(it.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (draggedId) reorder(draggedId, it.id); setDraggedId(null); }}
                  className="border-b border-border last:border-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {it.image_url ? (
                        <img src={it.image_url} alt={it.name} className="h-10 w-10 rounded-lg object-cover border border-border" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-border bg-background text-xs text-muted-foreground">No img</div>
                      )}
                      <div>
                        <p className="font-medium text-foreground">{it.name}</p>
                        {it.description ? <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">{it.description}</p> : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{it.category ?? "—"}</td>
                  <td className="px-4 py-3 text-foreground">₦{Number(it.price).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${it.available ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground"}`}>
                      {it.available ? "Available" : "Paused"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="relative inline-block text-left" data-action-menu>
                      <button
                        type="button"
                        onClick={(e) => {
                          const btn = e.currentTarget.getBoundingClientRect();
                          setActionOpen((cur) => (cur?.id === it.id ? null : { id: it.id, top: btn.bottom + 4, right: window.innerWidth - btn.right }));
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted"
                        aria-haspopup="menu"
                        aria-expanded={actionOpen?.id === it.id}
                        aria-label={`Actions for ${it.name}`}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" />
                        </svg>
                      </button>
                      {actionOpen?.id === it.id ? (
                        <div role="menu" className="fixed z-50 w-36 rounded-xl border border-border bg-card p-1 shadow-lg" style={{ top: actionOpen.top, right: actionOpen.right }}>
                          <button type="button" role="menuitem" onClick={() => { setActionOpen(null); openEdit(it); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted">Edit</button>
                          <button type="button" role="menuitem" onClick={() => { setActionOpen(null); toggleAvailable(it); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted">{it.available ? "Inactivate" : "Activate"}</button>
                          <button type="button" role="menuitem" onClick={() => { setActionOpen(null); softDelete(it); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">Delete</button>
                        </div>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {items.length === 0 ? (
                <tr><td className="px-4 py-10 text-center text-sm text-muted-foreground" colSpan={5}>No menu items yet. Add your first item.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
      <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium text-foreground">Categories</p>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground">
                {c.name}
                <button type="button" onClick={() => deleteCategory(c)} className="text-muted-foreground hover:text-foreground" aria-label={`Remove ${c.name}`}>×</button>
              </span>
            ))}
            {categories.length === 0 ? <span className="text-xs text-muted-foreground">None yet</span> : null}
          </div>
          <form onSubmit={addCategory} className="ml-auto flex items-center gap-2">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="New category"
              className="h-9 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              maxLength={30}
            />
            <Button type="submit" size="sm" variant="secondary">Add</Button>
          </form>
        </div>
      </Card>

      <Modal open={formOpen} onClose={() => { setFormOpen(false); setEditing(null); }} title={editing ? "Edit item" : "Add menu item"}>
        <form onSubmit={saveItem} className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={50} />
          <Input label="Price (₦)" type="number" min="0.01" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <div className="sm:col-span-2">
            <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={200} />
          </div>
          <div>
            <label className="flex flex-col gap-2 text-sm text-foreground">
              <span className="text-muted-foreground">Category</span>
              <input
                list="cat-options"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                maxLength={30}
                className="h-10 rounded-xl border border-border bg-card px-3 text-foreground"
                placeholder="e.g. Rice, Drinks"
              />
              <datalist id="cat-options">{catNames.map((c) => <option key={c} value={c} />)}</datalist>
            </label>
          </div>
          <Input label="Prep time (min)" type="number" min="1" max="60" value={form.prep_time_estimate} onChange={(e) => setForm({ ...form, prep_time_estimate: e.target.value })} />
          <div className="sm:col-span-2">
            <p className="text-sm text-muted-foreground">Photo (optional, max 2MB)</p>
            <div className="mt-2 flex items-center gap-4">
              {form.image_url ? (
                <img src={form.image_url} alt="Menu item preview" className="h-20 w-20 rounded-xl border border-border object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-border bg-background text-xs text-muted-foreground">No photo</div>
              )}
              <div className="flex flex-col gap-2">
                <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground hover:bg-muted">
                  <span>{form.image_url ? "Change photo" : "Upload photo"}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImageUpload(f); e.target.value = ""; }} className="sr-only" />
                </label>
                {form.image_url ? (
                  <button type="button" onClick={() => setForm((f) => ({ ...f, image_url: "" }))} className="text-left text-xs text-muted-foreground hover:text-foreground">Remove photo</button>
                ) : null}
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Toggle defaultChecked={form.available} label="Available" onChange={(v) => setForm({ ...form, available: v })} />
          </div>
          <div className="sm:col-span-2 flex gap-3">
            <Button type="submit">{editing ? "Save changes" : "Add item"}</Button>
            <Button type="button" variant="secondary" onClick={() => { setFormOpen(false); setEditing(null); }}>Cancel</Button>
          </div>
        </form>
      </Modal>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import menu items (CSV)">
        <p className="text-sm text-muted-foreground">Columns: name, price, category, description, available, prep_time_estimate.</p>
        <input ref={fileRef} type="file" accept=".csv" onChange={handleCsvFile} className="mt-4 text-sm" />
        {csvErrors.length > 0 ? (
          <div className="mt-3 space-y-1">
            {csvErrors.map((e, i) => <p key={i} className="text-sm text-red-600">{e}</p>)}
          </div>
        ) : null}
        {csvRows.length > 0 ? (
          <>
            <div className="mt-4 max-h-60 overflow-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-3 py-2">name</th>
                    <th className="px-3 py-2">price</th>
                    <th className="px-3 py-2">category</th>
                    <th className="px-3 py-2">available</th>
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(0, 20).map((r, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="px-3 py-2">{r.name}</td>
                      <td className="px-3 py-2">{r.price}</td>
                      <td className="px-3 py-2">{r.category}</td>
                      <td className="px-3 py-2">{r.available}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex gap-3">
              <Button onClick={importCsv} disabled={csvErrors.length > 0}>Import {csvRows.length} rows</Button>
              <Button variant="secondary" onClick={() => setImportOpen(false)}>Cancel</Button>
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
