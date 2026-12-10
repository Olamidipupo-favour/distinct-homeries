import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
 try {
 const body = await request.json();
 const orderId = body?.order_id;
 if (!orderId) return NextResponse.json({ error: "order_id required" }, { status: 400 });
 const supabase = await createClient();
 // verify caller is admin/manager/cashier
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
 const { data: roleRow } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
 const role = roleRow?.role;
 if (!["owner","manager","cashier"].includes(role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
 // insert a completed payment (cash) for full total
 const { data: order } = await supabase.from("orders").select("total,discount").eq("id", orderId).single();
 if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
 const amount = Number(order.total) - Number(order.discount ?? 0);
 const { error: payErr } = await supabase.from("payments").insert({ order_id: orderId, method: "cash", amount, cashier_id: user.id, status: "completed" });
 if (payErr) return NextResponse.json({ error: payErr.message }, { status: 500 });
 const { data: pays } = await supabase.from("payments").select("amount").eq("order_id", orderId);
 const paid = (pays ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
 const total = Number(order.total) - Number(order.discount ?? 0);
 const status = paid >= total - 0.001 ? "paid" : paid > 0 ? "partial" : "unpaid";
 await supabase.from("orders").update({ payment_status: status }).eq("id", orderId);
 return NextResponse.json({ ok: true, payment_status: status });
 } catch (e: any) {
 return NextResponse.json({ error: String(e) }, { status: 500 });
 }
}
