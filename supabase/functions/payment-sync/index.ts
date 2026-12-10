import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: unpaid } = await supabase
    .from("orders")
    .select("id,order_number,total,payment_status")
    .eq("payment_status", "unpaid")
    .gt("total", 0)
    .limit(30);

  if (!unpaid || unpaid.length === 0) {
    return new Response(JSON.stringify({ ok: true, synced: 0, checked: 0 }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  const secret = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
  if (!secret) {
    return new Response(JSON.stringify({ ok: false, error: "Missing FLUTTERWAVE_SECRET_KEY" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }

  let synced = 0;
  for (const o of unpaid) {
    try {
      // skip if a completed flutterwave payment already exists
      const { data: existing } = await supabase.from("payments").select("id").eq("order_id", o.id).eq("status", "completed").limit(1);
      if (existing && existing.length > 0) continue;

      const res = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(o.order_number)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json().catch(() => ({}));
      const tx = data?.data;
      if (data?.status === "success" && tx?.status === "successful" && Number(tx?.amount) >= Number(o.total)) {
        await supabase.from("payments").insert({
          order_id: o.id,
          method: "flutterwave",
          amount: Number(o.total),
          status: "completed",
          reference: String(tx?.id ?? o.order_number),
        });
        await supabase.from("orders").update({ payment_status: "paid" }).eq("id", o.id).neq("payment_status", "paid");
        synced++;
      }
    } catch (_) { /* skip */ }
  }

  return new Response(JSON.stringify({ ok: true, synced, checked: unpaid.length }), {
    headers: { "Content-Type": "application/json" },
  });
});
