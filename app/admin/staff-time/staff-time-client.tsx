"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Input, Select, Button } from "@/components/ui";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Staff = { id: string; full_name: string | null; role: string };
type Entry = { id: string; created_at: string; approved_by: string | null; data: any };

const PER_PAGE = 8;

export function StaffTimeClient() {
 const [staff, setStaff] = useState<Staff[]>([]);
 const [entries, setEntries] = useState<Entry[]>([]);
 const [staffId, setStaffId] = useState("");
 const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
 const [clockIn, setClockIn] = useState("09:00");
 const [clockOut, setClockOut] = useState("17:00");
 const [notes, setNotes] = useState("");
 const [page, setPage] = useState(1);

 useEffect(() => {
  (async () => {
   const supabase = createClient();
   const { data } = await supabase.from("user_profiles").select("id,full_name,role").order("full_name");
   setStaff((data ?? []) as Staff[]);
   const locCookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
   const locationId = decodeURIComponent(locCookie);
   let rq = supabase.from("manual_entries").select("id,created_at,approved_by,data,location_id").eq("type", "staff_time").order("created_at", { ascending: false });
   if (locationId) rq = rq.eq("location_id", locationId);
   const { data: rows } = await rq;
   setEntries((rows ?? []) as Entry[]);
  })();
 }, []);

 const today = new Date().toISOString().slice(0, 10);
 const totalPages = pageCount(entries.length, PER_PAGE);
 const safePage = Math.min(page, totalPages);
 const pageRows = paginate(entries, safePage, PER_PAGE);
 const selectedStaff = staff.find((s) => s.id === staffId) ?? null;

 async function submit(e: React.FormEvent) {
  e.preventDefault();
  if (!staffId) { toast("Select a staff member."); return; }
  if (!date || date > today) { toast("Date cannot be in the future."); return; }
  if (!clockIn || !clockOut) { toast("Clock in and clock out are required."); return; }
  const start = new Date(`2000-01-01T${clockIn}:00`).getTime();
  const end = new Date(`2000-01-01T${clockOut}:00`).getTime();
  if (end <= start) { toast("Clock out must be after clock in."); return; }
  const hours = Math.round(((end - start) / 3600000) * 100) / 100;
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const prof = staff.find((s) => s.id === staffId);
  const { data: loc } = await supabase.from("locations").select("id").limit(1).maybeSingle();
  const { data, error } = await supabase.from("manual_entries").insert({
   location_id: loc?.id ?? null,
   type: "staff_time",
   data: { staff_id: staffId, staff_name: prof?.full_name ?? null, date, clock_in: clockIn, clock_out: clockOut, hours, role: prof?.role ?? null, notes },
   entered_by: user.id,
   approved_by: null,
  }).select("id,created_at,approved_by,data").single();
  if (error) { toast(error.message); return; }
  if (data) setEntries((r) => [data as Entry, ...r]);
  setNotes("");
  toast("Staff time entry recorded (pending approval).");
 }

 return (
  <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
   <Card className="p-5 h-fit">
    <h2 className="text-lg font-semibold">New entry</h2>
    <p className="mt-1 text-sm text-muted-foreground">Role is taken from the staff member&apos;s account.</p>
    <form onSubmit={submit} className="mt-4 space-y-4">
     <Select label="Staff member" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
      <option value="">Select staff</option>
      {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name ?? s.id}</option>)}
     </Select>
     {selectedStaff ? (
      <p className="text-xs text-muted-foreground">Role: <span className="capitalize text-foreground">{selectedStaff.role}</span></p>
     ) : null}
     <Input label="Date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
     <div className="grid grid-cols-2 gap-3">
      <Input label="Clock in" type="time" value={clockIn} onChange={(e) => setClockIn(e.target.value)} />
      <Input label="Clock out" type="time" value={clockOut} onChange={(e) => setClockOut(e.target.value)} />
     </div>
     <label className="flex flex-col gap-2 text-sm text-foreground">
      <span className="text-muted-foreground">Notes (optional)</span>
      <textarea className="min-h-20 rounded-xl border border-border bg-card px-3 py-2 text-sm" value={notes} onChange={(e) => setNotes(e.target.value)} />
     </label>
     <Button type="submit">Record entry</Button>
    </form>
   </Card>

   <div>
    <h2 className="text-lg font-semibold">Recent entries</h2>
    {entries.length === 0 ? (
     <div className="mt-4"><EmptyState icon={<NavIcon name="clock" />} title="No staff time entries" description="Entries you record will appear here pending manager approval." /></div>
    ) : (
     <>
      <div className="mt-4 space-y-3">
       {pageRows.map((e) => (
        <Card key={e.id} className="p-4">
         <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
           <p className="text-sm font-medium text-foreground">{(e.data as any)?.staff_name ?? "Staff"}</p>
           <p className="text-sm text-muted-foreground">{(e.data as any)?.date} · {(e.data as any)?.clock_in}–{(e.data as any)?.clock_out} · {(e.data as any)?.hours}h{(e.data as any)?.role ? ` · ${(e.data as any)?.role}` : ""}</p>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-xs ${e.approved_by ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{e.approved_by ? "Approved" : "Pending"}</span>
         </div>
         {(e.data as any)?.notes ? <p className="mt-2 text-xs text-muted-foreground">{(e.data as any)?.notes}</p> : null}
        </Card>
       ))}
      </div>
      <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
     </>
    )}
   </div>
  </div>
 );
}
