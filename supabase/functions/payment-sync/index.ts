import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: unpaid } = await supabase
    .from("orders")
    .select("id,order_number,total")
    .eq("payment_status", "unpaid")
    .gt("total", 0)
    .limit(20);

  if (!unpaid || unpaid.length === 0) {
    return new Response(JSON.stringify({ ok: true, synced: 0 }), {
      headers: { "Content-Type": "application/json" },
    });
  }

  let synced = 0;
  for (const o of unpaid) {
    try {
      const secret = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
      if (!secret) continue;
      const res = await fetch(`https://api.flutterwave.com/v3/transactions/${o.order_number}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json();
      if (data?.data?.status === "success") {
        await supabase.from("payments").insert({
          order_id: o.id,
          method: "flutterwave",
          amount: Number(o.total),
          status: "completed",
          reference: o.order_number,
        });
        await supabase.from("orders").update({ payment_status: "paid" }).eq("id", o.id);
        synced++;
      }
    } catch {}
  }

  return new Response(JSON.stringify({ ok: true, synced }), {
    headers: { "Content-Type": "application/json" },
  });
});
