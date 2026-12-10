"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Select, Button, Input } from "@/components/ui";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Entry = { id: string; type: string; data: any; entered_by: string | null; approved_by: string | null; created_at: string; location_id: string | null };
type Filters = { type: string; from: string; to: string; userId: string };

function titleCase(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function Field({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm text-foreground">{String(value)}</p>
    </div>
  );
}

function EntryDetails({ entry }: { entry: Entry }) {
  const d = entry.data && typeof entry.data === "object" ? (entry.data as any) : null;
  if (!d) return <p className="mt-3 text-sm text-muted-foreground">No details recorded.</p>;

  if (entry.type === "staff_time") {
    return (
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Staff" value={d.staff_name ?? d.staff_id} />
        <Field label="Date" value={d.date} />
        <Field label="Clock in" value={d.clock_in} />
        <Field label="Clock out" value={d.clock_out} />
        <Field label="Hours" value={d.hours != null ? `${d.hours}h` : null} />
        <Field label="Role" value={d.role} />
        {d.notes ? <div className="sm:col-span-2 lg:col-span-4"><Field label="Notes" value={d.notes} /></div> : null}
      </div>
    );
  }

  if (entry.type === "cash_sale" || entry.type === "manual_sale") {
    return (
      <div className="mt-3 space-y-3">
        {Array.isArray(d.items) && d.items.length > 0 ? (
          <ul className="space-y-1 text-sm">
            {d.items.map((it: any, i: number) => (
              <li key={i} className="flex justify-between">
                <span>{it.qty} x {it.name ?? it.item_id}</span>
                <span>₦{(Number(it.unit_price) * Number(it.qty)).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Total" value={d.total != null ? `₦${Number(d.total).toFixed(2)}` : null} />
          <Field label="Timestamp" value={d.timestamp} />
          <Field label="Cashier" value={d.cashier} />
        </div>
      </div>
    );
  }

  // Generic readable fallback for other manual entry types (cash_sale, inventory_adj, etc.)
  const entries = Object.entries(d).filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (entries.length === 0) return <p className="mt-3 text-sm text-muted-foreground">No details recorded.</p>;
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {entries.map(([k, v]) => (
        <Field
          key={k}
          label={titleCase(k)}
          value={typeof v === "object" ? JSON.stringify(v) : (v as string | number)}
        />
      ))}
    </div>
  );
}

export function AuditClient() {
 const [entries, setEntries] = useState<Entry[]>([]);
 const [filters, setFilters] = useState<Filters>({ type: "", from: "", to: "", userId: "" });
 const [profiles, setProfiles] = useState<Record<string, string>>({});
 const [user, setUser] = useState<{ id: string } | null>(null);
 const [loading, setLoading] = useState(true);
 const [page, setPage] = useState(1);
 const PER_PAGE = 10;
 const totalPages = pageCount(entries.length, PER_PAGE);
 const safePage = Math.min(page, totalPages);
 const pageRows = paginate(entries, safePage, PER_PAGE);

 useEffect(() => {
  (async () => {
   const supabase = createClient();
   const locCookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
   const locationId = decodeURIComponent(locCookie);
   let q0 = supabase.from("manual_entries").select("id,type,data,entered_by,approved_by,created_at,location_id").order("created_at", { ascending: false });
   if (locationId) q0 = q0.eq("location_id", locationId);
   const { data } = await q0;
   setEntries((data ?? []) as Entry[]);
   setPage(1);
   const { data: profs } = await supabase.from("user_profiles").select("id,full_name");
   const m: Record<string, string> = {};
   for (const p of profs ?? []) m[p.id] = p.full_name ?? p.id;
   setProfiles(m);
   const u: any = await supabase.auth.getUser();
   const uUser = u.data?.user ?? null;
   setUser(uUser ? { id: uUser.id } : null);
   setLoading(false);
  })();
 }, []);

 async function applyFilters() {
  const supabase = createClient();
  let q = supabase.from("manual_entries").select("id,type,data,entered_by,approved_by,created_at,location_id").order("created_at", { ascending: false });
  const locCookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
  const locationId = decodeURIComponent(locCookie);
  if (locationId) q = q.eq("location_id", locationId);
  if (filters.type) q = q.eq("type", filters.type);
  if (filters.from) q = q.gte("created_at", new Date(filters.from).toISOString());
  if (filters.to) q = q.lte("created_at", new Date(filters.to + "T23:59:59").toISOString());
  if (filters.userId) q = q.eq("entered_by", filters.userId);
  const { data, error } = await q;
  if (error) { toast(error.message); return; }
  setEntries((data ?? []) as Entry[]);
  setPage(1);
 }

 async function approve(id: string) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from("manual_entries").update({ approved_by: user.id }).eq("id", id);
  if (error) { toast(error.message); return; }
  setEntries((rows) => rows.map((r) => (r.id === id ? { ...r, approved_by: user.id } : r)));
  toast("Entry approved.");
 }

 return (
  <div className="mt-6 space-y-4">
   <Card className="p-4">
    <div className="flex flex-wrap items-end gap-3">
     <div className="w-44">
      <Select label="Type" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
       <option value="">All types</option>
       <option value="cash_sale">Cash sale</option>
       <option value="inventory_adj">Inventory adjustment</option>
       <option value="staff_time">Staff time</option>
      </Select>
     </div>
     <div className="w-40"><Input label="From" type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></div>
     <div className="w-40"><Input label="To" type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></div>
     <div className="w-48">
      <Select label="Entered by" value={filters.userId} onChange={(e) => setFilters({ ...filters, userId: e.target.value })}>
       <option value="">Anyone</option>
       {Object.entries(profiles).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </Select>
     </div>
     <Button size="sm" onClick={applyFilters}>Apply filters</Button>
    </div>
   </Card>

   {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
   {!loading && entries.length === 0 ? (
    <EmptyState icon={<NavIcon name="clipboard" />} title="No manual entries" description="Manual cash sales, inventory adjustments, and staff-time entries will appear here for review." />
   ) : null}

   {pageRows.map((e) => (
    <Card key={e.id} className="p-4">
     <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
       <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-foreground">{titleCase(e.type)}</p>
        <span className={`rounded-full px-2 py-0.5 text-xs ${e.approved_by ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
         {e.approved_by ? "Approved" : "Pending"}
        </span>
       </div>
       <p className="mt-1 text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</p>
      </div>
      {e.approved_by === null && user ? <Button size="sm" variant="secondary" onClick={() => approve(e.id)}>Approve</Button> : null}
     </div>
     <EntryDetails entry={e} />
     <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
      Entered by: {e.entered_by ? (profiles[e.entered_by] ?? e.entered_by) : "—"} · Approved by: {e.approved_by ? (profiles[e.approved_by] ?? e.approved_by) : "—"}
     </p>
    </Card>
   ))}
   <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
  </div>
 );
}
