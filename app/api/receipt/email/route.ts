import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
 const body = await request.json();
 const orderId = body.orderId;
 if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });
 const supabaseAuth = await createClient();
 const { data: { user } } = await supabaseAuth.auth.getUser();
 if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
 if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: "Resend not configured" }, { status: 501 });
 const supabase = await createClient();
 const { data: order } = await supabase
  .from("orders")
  .select("id,order_number,created_at,table_id,total,tax,discount,customer_id,location_id")
  .eq("id", orderId)
  .maybeSingle();
 if (!order || !order.customer_id) return NextResponse.json({ error: "No customer email" }, { status: 400 });
 const admin = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
 const u: any = await admin.auth.admin.getUserById(order.customer_id);
 if (!u?.data?.user?.email) return NextResponse.json({ error: "No customer email" }, { status: 400 });
 const { data: loc } = await supabase.from("locations").select("name,address").eq("id", order.location_id).maybeSingle();
 const { data: rawItems } = await supabase
  .from("order_items")
  .select("quantity,menu_items(name,price)")
  .eq("order_id", order.id);
 const items = (rawItems ?? []) as unknown as { quantity: number; menu_items: { name: string; price: number } | null }[];
 const subtotal = items.reduce((s, r) => s + (r.menu_items ? Number(r.menu_items.price) * r.quantity : 0), 0);
 const html = `<!doctype html><html><body style="font-family:sans-serif">
<h1>Receipt ${order.order_number}</h1>
<p>${loc?.name ?? "Restaurant"}${loc?.address ? " - " + loc.address : ""}</p>
<p>Order #${order.order_number} - ${new Date(order.created_at).toLocaleString()}</p>
<p>Table: ${order.table_id ?? "—"}</p>
<ul>${items.map((r) => `<li>${r.quantity} x ${r.menu_items?.name ?? "?"} - ₦${(r.menu_items ? Number(r.menu_items.price) * r.quantity : 0).toFixed(2)}</li>`).join("")}</ul>
<p>Subtotal: ₦${subtotal.toFixed(2)}</p>
<p>Tax: ₦${Number(order.tax).toFixed(2)}</p>
<p>Discount: ₦${Number(order.discount).toFixed(2)}</p>
<p>Total: ₦${Number(order.total).toFixed(2)}</p>
<p>Thank you!</p>
</body></html>`;
 const res = await fetch("https://api.resend.com/emails", {
 method: "POST",
 headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
 body: JSON.stringify({ from: process.env.RESEND_FROM ?? "no-reply@distinct.app", to: u.data.user.email, subject: `Receipt ${order.order_number}`, html }),
 });
 if (!res.ok) return NextResponse.json({ error: "Resend failed" }, { status: 502 });
 return NextResponse.json({ ok: true });
}
