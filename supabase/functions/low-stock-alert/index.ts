import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: low, error } = await supabase
    .from("ingredients")
    .select("id,name,stock,low_stock_threshold,location_id")
    .lt("stock", 999999); // filter in code below (supabase-js can't compare columns directly here)

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });

  const alerts = (low ?? []).filter((i) => Number(i.stock) < Number(i.low_stock_threshold));
  // TODO(prompt 17): send push notification to managers for each alert.
  return new Response(JSON.stringify({ ok: true, alerts: alerts.length }), {
    headers: { "Content-Type": "application/json" },
  });
});
