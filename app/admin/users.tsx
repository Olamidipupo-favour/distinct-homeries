"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Select, Input } from "@/components/ui";
import { Modal } from "@/components/modal";
import { toast } from "@/lib/toast";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Role = "owner" | "manager" | "cashier" | "kitchen" | "customer";
type Profile = { id: string; full_name: string | null; role: Role; created_at: string };

const roles: { value: string; label: string }[] = [
 { value: "owner", label: "Owner" },
 { value: "manager", label: "Manager" },
 { value: "cashier", label: "Cashier" },
 { value: "kitchen", label: "Kitchen" },
 { value: "customer", label: "Customer" },
];

const PER_PAGE = 10;

export function AdminUsers({ profiles, currentUserId, currentRole }: { profiles: Profile[]; currentUserId: string; currentRole: Role }) {
 const [rows, setRows] = useState(profiles);
 const [editing, setEditing] = useState<Profile | null>(null);
 const [saving, setSaving] = useState(false);
 const [q, setQ] = useState("");
 const [roleFilter, setRoleFilter] = useState("all");
 const [page, setPage] = useState(1);

 const filtered = useMemo(() => {
  const term = q.trim().toLowerCase();
  return rows.filter((p) => {
   if (roleFilter !== "all" && p.role !== roleFilter) return false;
   if (!term) return true;
   return (p.full_name ?? "").toLowerCase().includes(term) || p.id.toLowerCase().includes(term);
  });
 }, [rows, q, roleFilter]);

 const totalPages = pageCount(filtered.length, PER_PAGE);
 const safePage = Math.min(page, totalPages);
 const pageRows = paginate(filtered, safePage, PER_PAGE);

 function openEdit(p: Profile) {
  if (p.id === currentUserId) return;
  setEditing(p);
 }

 async function save() {
  if (!editing) return;
  if (editing.id === currentUserId) { toast("You cannot change your own role."); return; }
  if (currentRole !== "owner" && editing.role === "owner") { toast("Only an owner can assign the owner role."); return; }
  setSaving(true);
  const supabase = createClient();
  const { error } = await supabase.from("user_profiles").update({ role: editing.role }).eq("id", editing.id);
  setSaving(false);
  if (error) { toast(error.message); return; }
  setRows((r) => r.map((x) => (x.id === editing.id ? { ...x, role: editing.role } : x)));
  toast("Role updated.");
  setEditing(null);
 }

 return (
  <div className="space-y-4">
   <div className="flex flex-wrap items-end gap-3">
    <div className="w-64"><Input label="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Name or user id" /></div>
    <div className="w-44">
     <Select label="Role" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
      <option value="all">All roles</option>
      {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
     </Select>
    </div>
    <p className="pb-2 text-sm text-muted-foreground">{filtered.length} user{filtered.length === 1 ? "" : "s"}</p>
   </div>

   <div className="overflow-x-auto rounded-2xl border border-border bg-card">
    <table className="w-full text-left text-sm">
     <thead className="bg-background text-muted-foreground">
      <tr className="border-b border-border">
       <th className="px-4 py-3 font-normal">User</th>
       <th className="px-4 py-3 font-normal">Role</th>
       <th className="px-4 py-3 font-normal">Joined</th>
       <th className="px-4 py-3 font-normal text-right">Action</th>
      </tr>
     </thead>
     <tbody>
      {pageRows.map((p) => (
       <tr key={p.id} className="border-b border-border last:border-0">
        <td className="px-4 py-3">
         <p className="font-medium text-foreground">{p.full_name || "No name"}</p>
         <p className="text-xs text-muted-foreground">{p.id}</p>
        </td>
        <td className="px-4 py-3"><span className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground capitalize">{p.role}</span></td>
        <td className="px-4 py-3 text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</td>
        <td className="px-4 py-3 text-right"><Button variant="secondary" size="sm" onClick={() => openEdit(p)}>Edit role</Button></td>
       </tr>
      ))}
      {pageRows.length === 0 ? (
       <tr><td colSpan={4} className="px-4 py-8"><EmptyState icon={<NavIcon name="users" />} title="No users found" description="Try a different search or role filter." /></td></tr>
      ) : null}
     </tbody>
    </table>
   </div>
   <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />

   <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit user role">
    {editing ? (
     <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{editing.full_name || editing.id}</p>
      <Select label="Role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as Role })}>
       {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </Select>
      <div className="flex gap-2">
       <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
       <Button variant="primary" size="sm" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
      </div>
     </div>
    ) : null}
   </Modal>
  </div>
 );
}
