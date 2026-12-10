import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const hits = new Map<string, { count: number; reset: number }>();
function rateLimit(ip: string, limit = 20, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const cur = hits.get(ip);
  if (!cur || now > cur.reset) { hits.set(ip, { count: 1, reset: now + windowMs }); return true; }
  if (cur.count >= limit) return false;
  cur.count++; return true;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const body = await request.json().catch(() => null) as { order_number?: string } | null;
  const orderNumber = (body?.order_number || "").trim();
  if (!orderNumber) return NextResponse.json({ error: "Order not found" }, { status: 400 });

  const admin = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: o } = await admin.from("orders").select("id,status").eq("order_number", orderNumber).maybeSingle();
  if (!o) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!["placed", "accepted"].includes((o as any).status)) return NextResponse.json({ error: "Cannot cancel at this stage" }, { status: 400 });

  const { error } = await admin.from("orders").update({ status: "cancelled", cancelled_reason: "customer_cancel" }).eq("id", (o as any).id).in("status", ["placed","accepted"]);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
