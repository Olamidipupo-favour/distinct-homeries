import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

type Line = { menu_item_id: string; quantity: number; unit_price: number; modifiers?: Record<string, unknown> };

const hits = new Map<string, { count: number; reset: number }>();
function rateLimit(ip: string, limit = 20, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const cur = hits.get(ip);
  if (!cur || now > cur.reset) { hits.set(ip, { count: 1, reset: now + windowMs }); return true; }
  if (cur.count >= limit) return false;
  cur.count++; return true;
}
function isUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "Too many orders. Try again later." }, { status: 429 });

  const body = await request.json().catch(() => null) as {
    locationId?: string; tableId?: string; customerName?: string | null; customerId?: string | null;
    items?: Line[]; total?: number; predictedMinutes?: number | null; features?: Record<string, unknown>;
  } | null;
  if (!body?.locationId || !body?.tableId || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }
  if (!isUuid(body.locationId) || !isUuid(body.tableId)) return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  if (body.customerId && !isUuid(body.customerId)) return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  if (body.items.length > 50) return NextResponse.json({ error: "Too many items" }, { status: 400 });
  const customerName = typeof body.customerName === "string" ? body.customerName.trim().slice(0, 80) : null;

  const items: Line[] = [];
  for (const l of body.items) {
    if (!isUuid(l?.menu_item_id)) return NextResponse.json({ error: "Invalid item" }, { status: 400 });
    const quantity = Number(l.quantity);
    const unit_price = Number(l.unit_price);
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100) return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
    if (!Number.isFinite(unit_price) || unit_price < 0 || unit_price > 500000) return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    const modifiers = l.modifiers && typeof l.modifiers === "object" && !Array.isArray(l.modifiers) ? l.modifiers : {};
    // cap modifiers payload
    const note = typeof (modifiers as { note?: unknown }).note === "string" ? (modifiers as { note: string }).note.slice(0, 200) : undefined;
    items.push({ menu_item_id: l.menu_item_id, quantity: Math.floor(quantity), unit_price, modifiers: note ? { note } : {} });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!key) return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  const admin = createSupabaseClient(url, key);

  const { data: loc, error: locErr } = await admin.from("locations").select("code,stations").eq("id", body.locationId).single();
  if (locErr || !loc) return NextResponse.json({ error: "Location not found" }, { status: 400 });

  // verify items belong to this location and use DB prices
  const ids = items.map((i) => i.menu_item_id);
  const { data: menuRows } = await admin.from("menu_items").select("id,price,location_id,available").in("id", ids);
  const menuMap = new Map((menuRows ?? []).map((m: any) => [m.id, m]));
  for (const it of items) {
    const m = menuMap.get(it.menu_item_id);
    if (!m || !m.available) return NextResponse.json({ error: "Item unavailable" }, { status: 400 });
    if (m.location_id && m.location_id !== body.locationId) return NextResponse.json({ error: "Item unavailable" }, { status: 400 });
    it.unit_price = Number(m.price); // trust DB price
  }

  const { data: table } = await admin.from("restaurant_tables").select("id,location_id").eq("id", body.tableId).maybeSingle();
  if (!table || (table as any).location_id !== body.locationId) return NextResponse.json({ error: "Invalid table" }, { status: 400 });

  const { data: orders } = await admin.from("orders").select("order_number").eq("location_id", body.locationId);
  let maxSeq = 0;
  for (const o of orders ?? []) {
    const m = /DH-[^-]+-(\d+)$/.exec((o as { order_number?: string }).order_number ?? "");
    if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
  }
  const orderNumber = `DH-${(loc as { code?: string }).code ?? "DH"}-${String(maxSeq + 1).padStart(3, "0")}`;

  const subtotal = items.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  if (subtotal <= 0 || subtotal > 5_000_000) return NextResponse.json({ error: "Invalid total" }, { status: 400 });
  const station = (((loc as { stations?: string }).stations ?? "").split(",")[0]?.trim() || null);

  const { data: orderData, error: orderErr } = await admin.from("orders").insert({
    location_id: body.locationId,
    table_id: body.tableId,
    customer_name: customerName || null,
    customer_id: body.customerId || null,
    status: "placed",
    total: subtotal,
    tax: 0,
    discount: 0,
    payment_status: "unpaid",
    station,
    order_number: orderNumber,
  }).select().single();

  if (orderErr || !orderData) return NextResponse.json({ error: orderErr?.message ?? "Order insert failed" }, { status: 400 });

  const rows = items.map((l) => ({
    order_id: (orderData as { id: string }).id,
    menu_item_id: l.menu_item_id,
    quantity: l.quantity,
    unit_price: l.unit_price,
    modifiers: l.modifiers ?? {},
  }));
  const { error: itemErr } = await admin.from("order_items").insert(rows);
  if (itemErr) return NextResponse.json({ error: itemErr.message }, { status: 400 });

  if (body.predictedMinutes != null && Number.isFinite(Number(body.predictedMinutes))) {
    await admin.from("wait_time_logs").insert({
      order_id: (orderData as { id: string }).id,
      predicted_minutes: Number(body.predictedMinutes),
      features: body.features && typeof body.features === "object" ? body.features : {},
    });
  }

  return NextResponse.json({ order: orderData, order_number: orderNumber });
}
