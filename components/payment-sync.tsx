"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

async function syncUnpaid(supabase: any) {
 const { data: unpaid } = await supabase
  .from("orders")
  .select("id,order_number,total")
  .eq("payment_status", "unpaid")
  .gt("total", 0)
  .limit(20);
 if (!unpaid || unpaid.length === 0) return;
 for (const o of unpaid) {
  try {
   const res = await fetch("/api/flutterwave/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tx_ref: o.order_number }),
   });
   const data = await res.json();
   if (data?.status === "success") {
    await supabase.from("payments").insert({
      order_id: o.id,
      method: "flutterwave",
      amount: Number(o.total),
      status: "completed",
      reference: o.order_number,
    });
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", o.id);
   }
  } catch {}
 }
}

export function PaymentSync() {
 useEffect(() => {
  (async () => {
   const supabase = createClient();
   await syncUnpaid(supabase);
  })();
  const t = setInterval(() => {
   (async () => {
    const supabase = createClient();
    await syncUnpaid(supabase);
   })();
  }, 60000);
  return () => clearInterval(t);
 }, []);
 return null;
}
