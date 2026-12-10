import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";

function rangeStart(range: string): string {
 const d = new Date();
 if (range === "7d") d.setDate(d.getDate() - 7);
 else if (range === "30d") d.setDate(d.getDate() - 30);
 else d.setHours(0, 0, 0, 0);
 return d.toISOString();
}

function toCsv(rows: any[]): string {
 if (!rows.length) return "";
 const cols = Object.keys(rows[0]);
 const esc = (v: any) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
 };
 return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export async function GET(request: Request) {
 const url = new URL(request.url);
 const type = url.searchParams.get("type") ?? "orders";
 const range = url.searchParams.get("range") ?? "today";
 const location = url.searchParams.get("location");
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) return new NextResponse("Unauthorized", { status: 401 });
 const role = await getRole(user);
 if (!role || !["owner", "manager"].includes(role)) return new NextResponse("Forbidden", { status: 403 });

 const start = rangeStart(range);
 let rows: any[] = [];
 if (type === "orders") {
  let q = supabase.from("orders").select("id,order_number,status,total,tax,discount,created_at,picked_up_at,customer_name,location_id").gte("created_at", start);
  if (location) q = q.eq("location_id", location);
  const { data } = await q;
  rows = data ?? [];
 } else if (type === "payments") {
  const q = supabase.from("payments").select("id,order_id,method,amount,status,reference,created_at").gte("created_at", start);
  const { data } = await q;
  rows = data ?? [];
 } else if (type === "inventory") {
  let q = supabase.from("ingredients").select("id,name,current_stock,low_stock_threshold,location_id");
  if (location) q = q.eq("location_id", location);
  const { data } = await q;
  rows = data ?? [];
 } else if (type === "staff_time") {
  const { data } = await supabase.from("manual_entries").select("id,type,data,entered_by,approved_by,created_at,location_id").eq("type", "staff_time");
  rows = data ?? [];
 }

 const csv = toCsv(rows);
 return new NextResponse(csv, {
  headers: {
   "Content-Type": "text/csv",
   "Content-Disposition": `attachment; filename="${type}-${range}.csv"`,
  },
 });
}
