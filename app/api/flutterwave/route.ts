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

  const secret = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Missing FLUTTERWAVE_SECRET_KEY" }, { status: 500 });
  try {
    const body = await request.json();
    const txRef = String(body?.tx_ref || "").trim();
    const amount = Number(body?.amount);
    if (!txRef || !Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: "Invalid payment request" }, { status: 400 });

    // verify order exists and amount matches
    const admin = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data: order } = await admin.from("orders").select("id,total,payment_status,order_number").eq("order_number", txRef).maybeSingle();
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if ((order as any).payment_status === "paid") return NextResponse.json({ error: "Order already paid" }, { status: 400 });
    if (Math.abs(Number((order as any).total) - amount) > 0.01) return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });

    const res = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...body, amount: Number((order as any).total) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.status !== "success") {
      const msg = data?.message ?? "Flutterwave error";
      const status = res.status === 401 ? 502 : res.status;
      return NextResponse.json({ error: status === 502 ? "Payment service unavailable" : msg }, { status });
    }
    return NextResponse.json({ link: data?.data?.link ?? null });
  } catch (e) {
    return NextResponse.json({ error: "Payment init failed" }, { status: 500 });
  }
}
