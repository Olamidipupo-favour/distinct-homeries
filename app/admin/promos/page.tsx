"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button, Input, Select } from "@/components/ui";
import { Modal } from "@/components/modal";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Promo = {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  expires_at?: string | null;
};

const empty = { code: "", discount_type: "percent", discount_value: "", max_uses: "", expires_at: "" };

function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "DH-";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default function PromosPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Promo | null>(null);
  const [actionOpen, setActionOpen] = useState<{ id: string; top: number; right: number } | null>(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;
  const supabase = createClient();
  const totalPages = pageCount(promos.length, PER_PAGE);
  const safePage = Math.min(page, totalPages);
  const pageRows = paginate(promos, safePage, PER_PAGE);

  async function load() {
    const { data, error } = await supabase.from("promo_codes").select("id,code,discount_type,discount_value,max_uses,used_count,active,expires_at").order("code", { ascending: true });
    if (error) { toast(error.message); return; }
    setPromos((data ?? []) as Promo[]);
  }
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!actionOpen) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("[data-action-menu]")) setActionOpen(null); };
    const onScroll = () => setActionOpen(null);
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", onScroll, true);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("scroll", onScroll, true); };
  }, [actionOpen]);

  function openCreate() { setEditing(null); setForm(empty); setOpen(true); }
  function openEdit(p: Promo) {
    setEditing(p);
    setForm({ code: p.code, discount_type: p.discount_type, discount_value: String(p.discount_value), max_uses: p.max_uses == null ? "" : String(p.max_uses), expires_at: p.expires_at ? p.expires_at.slice(0, 10) : "" });
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(form.discount_value);
    if (!form.code.trim()) { toast("Code is required."); return; }
    if (!Number.isFinite(value) || value <= 0) { toast("Value must be greater than 0."); return; }
    const payload = {
      code: form.code.trim().toUpperCase(),
      discount_type: form.discount_type,
      discount_value: value,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      active: editing ? editing.active : true,
      expires_at: form.expires_at ? new Date(form.expires_at + "T23:59:59").toISOString() : null,
    };
    if (editing) {
      const { error } = await supabase.from("promo_codes").update(payload).eq("id", editing.id);
      if (error) { toast(error.message); return; }
      toast("Promo updated.");
    } else {
      const { error } = await supabase.from("promo_codes").insert(payload);
      if (error) { toast(error.message); return; }
      toast("Promo created.");
    }
    setOpen(false); setEditing(null); load();
  }

  async function toggleActive(p: Promo) {
    const { error } = await supabase.from("promo_codes").update({ active: !p.active }).eq("id", p.id);
    if (error) { toast(error.message); return; }
    setPromos((rows) => rows.map((r) => (r.id === p.id ? { ...r, active: !r.active } : r)));
    toast(p.active ? "Promo deactivated." : "Promo activated.");
  }

  async function remove(p: Promo) {
    const { error } = await supabase.from("promo_codes").delete().eq("id", p.id);
    if (error) { toast(error.message); return; }
    setPromos((rows) => rows.filter((r) => r.id !== p.id));
    toast("Promo deleted.");
  }

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
                <h1 className="mt-3 text-[32px] font-normal">Promos</h1>
            <p className="mt-2 text-sm text-muted-foreground">Create and manage discount codes.</p>
          </div>
          <Button size="sm" onClick={openCreate}><span aria-hidden="true" className="mr-1 text-base leading-none">+</span>Add promo</Button>
        </div>

        <div className="mt-6">
          {promos.length === 0 ? (
            <EmptyState icon={<NavIcon name="tag" />} title="No promo codes yet" description="Create a promo code to offer customers a discount." action={<Button size="sm" onClick={openCreate}>Add promo</Button>} />
          ) : (
            <Card className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-background text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 font-normal">Code</th>
                    <th className="px-4 py-3 font-normal">Discount</th>
                    <th className="px-4 py-3 font-normal">Usage</th>
                    <th className="px-4 py-3 font-normal">Expiry</th>
                    <th className="px-4 py-3 font-normal">Status</th>
                    <th className="px-4 py-3 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((p) => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-foreground">{p.code}</td>
                      <td className="px-4 py-3 text-foreground">{p.discount_type === "percent" ? `${p.discount_value}%` : `₦${Number(p.discount_value).toFixed(2)}`}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.used_count ?? 0} / {p.max_uses ?? "∞"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{p.expires_at ? new Date(p.expires_at).toLocaleDateString() : "No expiry"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ${p.active ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground"}`}>
                          {p.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="relative inline-block text-left" data-action-menu>
                          <button type="button" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); setActionOpen((cur) => (cur?.id === p.id ? null : { id: p.id, top: b.bottom + 4, right: window.innerWidth - b.right })); }} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted" aria-haspopup="menu" aria-expanded={actionOpen?.id === p.id} aria-label={`Actions for ${p.code}`}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg>
                          </button>
                          {actionOpen?.id === p.id ? (
                            <div role="menu" className="fixed z-50 w-36 rounded-xl border border-border bg-card p-1 shadow-lg" style={{ top: actionOpen.top, right: actionOpen.right }}>
                              <button type="button" role="menuitem" onClick={() => { setActionOpen(null); openEdit(p); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted">Edit</button>
                              <button type="button" role="menuitem" onClick={() => { setActionOpen(null); toggleActive(p); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground hover:bg-muted">{p.active ? "Deactivate" : "Activate"}</button>
                              <button type="button" role="menuitem" onClick={() => { setActionOpen(null); remove(p); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">Delete</button>
                            </div>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
          <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
        </div>
      </div>

      <Modal open={open} onClose={() => { setOpen(false); setEditing(null); }} title={editing ? "Edit promo" : "Add promo"}>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="flex flex-col gap-2 text-sm text-foreground">
              <span className="text-muted-foreground">Code</span>
              <div className="flex gap-2">
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  required
                  maxLength={30}
                  className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-foreground"
                  placeholder="e.g. DH-SAVE10"
                />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, code: generateCode() }))}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-muted"
                  aria-label="Generate random code"
                  title="Generate random code"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="M15 15 21 21" /><path d="M4 4l5 5" />
                  </svg>
                </button>
              </div>
            </label>
          </div>
          <Select label="Discount type" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed amount (₦)</option>
          </Select>
          <Input label={form.discount_type === "percent" ? "Value (%)" : "Value (₦)"} type="number" min="0.01" step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} required />
          <Input label="Max uses (optional)" type="number" min="1" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} />
          <Input label="Expiry date (optional)" type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          <div className="sm:col-span-2 flex gap-3">
            <Button type="submit">{editing ? "Save changes" : "Create promo"}</Button>
            <Button type="button" variant="secondary" onClick={() => { setOpen(false); setEditing(null); }}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
