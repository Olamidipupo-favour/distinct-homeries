"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Input, Select, Button } from "@/components/ui";
import { Modal } from "@/components/modal";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";

type Location = {
  id: string; name: string; address: string | null; phone: string | null;
  tax_rate: number | null; receipt_mode: string | null; code: string | null;
  timezone: string | null; active: boolean | null; created_at: string;
};
type MenuItem = { id: string; name: string; price: number };
type Override = { id: string; location_id: string; menu_item_id: string; price: number | null; available: boolean | null; prep_time_estimate: number | null };

function genLocCode() { return "DH-" + Math.random().toString(36).slice(2, 6).toUpperCase(); }
const empty = { name: "", address: "", phone: "", tax_rate: "0", receipt_mode: "both", code: genLocCode(), timezone: "Africa/Lagos" };

export function LocationsClient({ initial }: { initial: Location[] }) {
  const [rows, setRows] = useState<Location[]>(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Location | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const [ovLoc, setOvLoc] = useState<Location | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [ovForm, setOvForm] = useState({ menu_item_id: "", price: "", available: "default", prep_time_estimate: "" });

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("menu_items").select("id,name,price").is("location_id", null).order("name");
      setMenuItems((data ?? []) as MenuItem[]);
    })();
  }, []);

  async function loadOverrides(locationId: string) {
    const supabase = createClient();
    const { data, error } = await supabase.from("menu_item_overrides").select("id,location_id,menu_item_id,price,available,prep_time_estimate").eq("location_id", locationId);
    if (error) { toast(error.message); return; }
    setOverrides((data ?? []) as Override[]);
  }

  function openCreate() { setEditing(null); setForm({ ...empty, code: genLocCode() }); setOpen(true); }
  function openEdit(l: Location) {
    setEditing(l);
    setForm({ name: l.name ?? "", address: l.address ?? "", phone: l.phone ?? "", tax_rate: String(l.tax_rate ?? 0), receipt_mode: l.receipt_mode ?? "both", code: l.code ?? "DH", timezone: l.timezone ?? "Africa/Lagos" });
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const tax = Number(form.tax_rate);
    if (!form.name.trim()) { toast("Name is required."); return; }
    if (!Number.isFinite(tax) || tax < 0 || tax > 1) { toast("Tax rate must be between 0 and 1."); return; }
    setSaving(true);
    const supabase = createClient();
    const payload = { name: form.name.trim(), address: form.address.trim() || null, phone: form.phone.trim() || null, tax_rate: tax, receipt_mode: form.receipt_mode, code: form.code.trim() || "DH", timezone: form.timezone.trim() || "Africa/Lagos" };
    if (editing) {
      const { data, error } = await supabase.from("locations").update(payload).eq("id", editing.id).select("id,name,address,phone,tax_rate,receipt_mode,code,timezone,active,created_at").single();
      setSaving(false);
      if (error) { toast(error.message); return; }
      setRows((r) => r.map((x) => (x.id === editing.id ? (data as Location) : x)));
      toast("Location updated.");
    } else {
      const { data, error } = await supabase.from("locations").insert({ ...payload, active: true }).select("id,name,address,phone,tax_rate,receipt_mode,code,timezone,active,created_at").single();
      setSaving(false);
      if (error) { toast(error.message); return; }
      if (data) setRows((r) => [...r, data as Location]);
      toast("Location created.");
    }
    setOpen(false); setEditing(null);
  }

  async function toggleActive(l: Location) {
    const next = !(l.active !== false);
    const supabase = createClient();
    const { error } = await supabase.from("locations").update({ active: next }).eq("id", l.id);
    if (error) { toast(error.message); return; }
    setRows((r) => r.map((x) => (x.id === l.id ? { ...x, active: next } : x)));
    toast(next ? "Location activated." : "Location deactivated.");
  }

  async function openOverrides(l: Location) {
    setOvLoc(l);
    setOvForm({ menu_item_id: "", price: "", available: "default", prep_time_estimate: "" });
    await loadOverrides(l.id);
  }

  async function saveOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!ovLoc || !ovForm.menu_item_id) { toast("Select a menu item."); return; }
    const supabase = createClient();
    const payload = {
      location_id: ovLoc.id,
      menu_item_id: ovForm.menu_item_id,
      price: ovForm.price === "" ? null : Number(ovForm.price),
      available: ovForm.available === "default" ? null : ovForm.available === "true",
      prep_time_estimate: ovForm.prep_time_estimate === "" ? null : Number(ovForm.prep_time_estimate),
    };
    const { error } = await supabase.from("menu_item_overrides").upsert(payload, { onConflict: "location_id,menu_item_id" });
    if (error) { toast(error.message); return; }
    toast("Override saved.");
    setOvForm({ menu_item_id: "", price: "", available: "default", prep_time_estimate: "" });
    await loadOverrides(ovLoc.id);
  }

  async function removeOverride(id: string) {
    const supabase = createClient();
    const { error } = await supabase.from("menu_item_overrides").delete().eq("id", id);
    if (error) { toast(error.message); return; }
    setOverrides((r) => r.filter((o) => o.id !== id));
    toast("Override removed.");
  }

  function itemName(id: string) { return menuItems.find((m) => m.id === id)?.name ?? id; }

  const activeCount = rows.filter((r) => r.active !== false).length;
  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">Locations</p><p className="mt-1 text-2xl font-semibold text-foreground">{rows.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Active</p><p className="mt-1 text-2xl font-semibold text-foreground">{activeCount}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Inactive</p><p className="mt-1 text-2xl font-semibold text-foreground">{rows.length - activeCount}</p></Card>
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{rows.length} location{rows.length === 1 ? "" : "s"}</p>
        <Button size="sm" onClick={openCreate}><span aria-hidden="true" className="mr-1 text-base leading-none">+</span>Add location</Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<NavIcon name="pin" />} title="No locations yet" description="Create a location to start taking orders." action={<Button size="sm" onClick={openCreate}>Add location</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((l) => {
            const active = l.active !== false;
            return (
              <Card key={l.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">{l.name}</h2>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground"}`}>{active ? "Active" : "Inactive"}</span>
                    </div>
                    {l.address ? <p className="mt-1 text-sm text-muted-foreground">{l.address}</p> : null}
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-muted-foreground">Phone</p><p className="text-foreground">{l.phone || "—"}</p></div>
                  <div><p className="text-muted-foreground">Code</p><p className="text-foreground">{l.code || "—"}</p></div>
                  <div><p className="text-muted-foreground">Tax rate</p><p className="text-foreground">{Number(l.tax_rate ?? 0)}</p></div>
                  <div><p className="text-muted-foreground">Receipt mode</p><p className="text-foreground capitalize">{l.receipt_mode || "both"}</p></div>
                  <div className="col-span-2"><p className="text-muted-foreground">Timezone</p><p className="text-foreground">{l.timezone || "Africa/Lagos"}</p></div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openEdit(l)}>Edit</Button>
                  <Button size="sm" variant="secondary" onClick={() => openOverrides(l)}>Menu overrides</Button>
                  <Button size="sm" variant="ghost" onClick={() => toggleActive(l)}>{active ? "Deactivate" : "Activate"}</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => { setOpen(false); setEditing(null); }} title={editing ? "Edit location" : "Add location"}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. DH" />
          <div className="sm:col-span-2"><Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+234..." />
          <Input label="Tax rate (0-1)" type="number" min="0" max="1" step="0.0001" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} />
          <Select label="Receipt mode" value={form.receipt_mode} onChange={(e) => setForm({ ...form, receipt_mode: e.target.value })}>
            <option value="both">Print + digital</option>
            <option value="print">Print only</option>
            <option value="digital">Digital only</option>
          </Select>
          <Input label="Timezone" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} placeholder="Africa/Lagos" />
          <div className="sm:col-span-2 flex gap-3">
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create location"}</Button>
            <Button type="button" variant="secondary" onClick={() => { setOpen(false); setEditing(null); }}>Cancel</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!ovLoc} onClose={() => setOvLoc(null)} title={ovLoc ? `Menu overrides — ${ovLoc.name}` : "Menu overrides"}>
        <p className="text-sm text-muted-foreground">Override global menu items for this location. Leave a field blank to use the global value.</p>
        <form onSubmit={saveOverride} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Select label="Global menu item" value={ovForm.menu_item_id} onChange={(e) => setOvForm({ ...ovForm, menu_item_id: e.target.value })}>
              <option value="">Select item</option>
              {menuItems.map((m) => <option key={m.id} value={m.id}>{m.name} (₦{Number(m.price).toFixed(2)})</option>)}
            </Select>
          </div>
          <Input label="Price override (₦)" type="number" min="0" step="0.01" value={ovForm.price} onChange={(e) => setOvForm({ ...ovForm, price: e.target.value })} placeholder="Use global" />
          <Input label="Prep time override (min)" type="number" min="0" step="1" value={ovForm.prep_time_estimate} onChange={(e) => setOvForm({ ...ovForm, prep_time_estimate: e.target.value })} placeholder="Use global" />
          <Select label="Availability" value={ovForm.available} onChange={(e) => setOvForm({ ...ovForm, available: e.target.value })}>
            <option value="default">Use global</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </Select>
          <div className="flex items-end"><Button type="submit" size="sm">Save override</Button></div>
        </form>

        <div className="mt-5 space-y-2">
          {overrides.length === 0 ? <p className="text-sm text-muted-foreground">No overrides for this location yet.</p> : overrides.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-sm">
              <div>
                <p className="font-medium text-foreground">{itemName(o.menu_item_id)}</p>
                <p className="text-muted-foreground">
                  {o.price != null ? `₦${Number(o.price).toFixed(2)}` : "Global price"}
                  {" · "}
                  {o.available == null ? "Global availability" : o.available ? "Available" : "Unavailable"}
                  {" · "}
                  {o.prep_time_estimate != null ? `${o.prep_time_estimate} min` : "Global prep time"}
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => removeOverride(o.id)}>Remove</Button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
