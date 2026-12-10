import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  const secret = Deno.env.get("FLUTTERWAVE_WEBHOOK_SECRET");
  if (!secret) return new Response("Missing FLUTTERWAVE_WEBHOOK_SECRET", { status: 500 });
  const raw = await req.text();
  const sig = req.headers.get("x-flutterwave-signature") ?? req.headers.get("X-Flutterwave-Signature");
  if (sig) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
    const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
    if (expected !== sig) return new Response("Invalid signature", { status: 401 });
  }
  try {
    const event = JSON.parse(raw);
    const data = event?.data ?? event;
    if (event?.event === "charge.succeeded" || data?.status === "success" || data?.status === "successful") {
      const txRef = data?.tx_ref ?? data?.reference;
      if (txRef) {
        const supabase = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );
        const { data: order } = await supabase
          .from("orders")
          .select("id,total,discount")
          .eq("order_number", txRef)
          .single();
        if (order) {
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
  return new Response("received", { status: 200 });
});
