import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const secret = process.env.FLUTTERWAVE_WEBHOOK_SECRET;
  const raw = await request.text();
  const sig = request.headers.get("x-flutterwave-signature") ?? request.headers.get("X-Flutterwave-Signature");
  if (secret && sig) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
    const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (expected !== sig) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  try {
    const event = JSON.parse(raw);
    const data = event?.data ?? event;
    if (event?.event === "charge.succeeded" || data?.status === "success" || data?.status === "successful") {
      const txRef = data?.tx_ref ?? data?.reference;
      if (txRef) {
        const supabase = await createClient();
        // find order by order_number = txRef
        const { data: order } = await supabase
          .from("orders")
          .select("id,total,discount")
          .eq("order_number", txRef)
          .single();
        if (order) {
          // check if already has a payment row for this tx_ref
          const { data: existing } = await supabase
            .from("payments")
            .select("id")
            .eq("order_id", order.id)
            .eq("reference", txRef)
            .limit(1);
          if (!existing || existing.length === 0) {
            await supabase.from("payments").insert({
              order_id: order.id,
              method: "flutterwave",
              amount: Number(data.amount ?? order.total - Number(order.discount ?? 0)),
              status: "completed",
              reference: txRef,
            });
            // recompute payment status
            const { data: pays } = await supabase.from("payments").select("amount").eq("order_id", order.id);
            const paid = (pays ?? []).reduce((s: number, p: any) => s + Number(p.amount), 0);
            const total = Number(order.total) - Number(order.discount ?? 0);
            let status = "unpaid";
            if (paid >= total - 0.001) status = "paid";
            else if (paid > 0) status = "partial";
            await supabase.from("orders").update({ payment_status: status }).eq("id", order.id);
          }
        }
      }
    }
  } catch {}
  return NextResponse.json({ received: true });
}
