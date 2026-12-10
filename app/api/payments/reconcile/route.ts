import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
 try {
 const body = await request.json();
 const { order_number, tx_ref } = body ?? {};
 if (!order_number || !tx_ref) return NextResponse.json({ error: "order_number and tx_ref required" }, { status: 400 });
 const supabaseAuth = await createClient();
 const { data: { user } } = await supabaseAuth.auth.getUser();
 if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
 const { data: roleRow } = await supabaseAuth.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
 if (!["owner","manager","cashier"].includes(roleRow?.role ?? "")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
 const supabase = await createClient();
 const { data: order } = await supabase.from("orders").select("id,total,discount,payment_status").eq("order_number", order_number).single();
 if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
 // check if payment already exists
 const { data: existing } = await supabase.from("payments").select("id").eq("order_id", order.id).eq("reference", tx_ref).limit(1);
 if (!existing || existing.length === 0) {
  const { error: payErr } = await supabase.from("payments").insert({
   order_id: order.id,
   method: "flutterwave",
   amount: Number(order.total) - Number(order.discount ?? 0),
   status: "completed",
   reference: tx_ref,
  });
  if (payErr) return NextResponse.json({ error: payErr.message }, { status: 500 });
 }
 const { data: pays } = await supabase.from("payments").select("amount").eq("order_id", order.id);
 const paid = (pays ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
 const total = Number(order.total) - Number(order.discount ?? 0);
 const status = paid >= total - 0.001 ? "paid" : paid > 0 ? "partial" : "unpaid";
 await supabase.from("orders").update({ payment_status: status }).eq("id", order.id);
 return NextResponse.json({ ok: true, payment_status: status });
 } catch (e: any) {
 return NextResponse.json({ error: String(e) }, { status: 500 });
 }
}
