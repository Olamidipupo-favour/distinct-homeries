"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui";
import { toast } from "@/lib/toast";

type Order = { id: string; order_number: string; status: string; total: number; customer_name: string | null; created_at: string; picked_up_at: string | null; customer_id: string | null };

const STEPS = ["placed", "accepted", "in_prep", "ready", "picked_up"];

export default function TrackClient({ orderNumber }: { orderNumber: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data, error: e } = await supabase
      .from("orders")
      .select("id,order_number,status,total,customer_name,created_at,picked_up_at,customer_id")
      .eq("order_number", orderNumber)
      .single();
    if (e || !data) { setError("Order not found."); return; }
    setOrder(data as Order);
    setError(null);
  }

  const [notifications, setNotifications] = useState<{ id: string; message: string; type: string }[]>([]);

  useEffect(() => {
    load();
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase.from("notifications").select("id,type,message").eq("user_id", data.user.id).eq("read", false).then(({ data: n }) => setNotifications(n ?? []));
    });
    const channel = supabase
      .channel(`track-${orderNumber}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `order_number=eq.${orderNumber}` }, () => load())
      .subscribe();
    const poll = setInterval(load, 10000);
    return () => { supabase.removeChannel(channel); clearInterval(poll); };
  }, [orderNumber]);

  useEffect(() => {
    if (order?.status === "picked_up" && order.picked_up_at) {
      (async () => {
        try {
          const supabase = createClient();
          // Actual prep time: picked_up_at - accepted transition (fallback created_at).
          const { data: acc } = await supabase
            .from("order_status_log")
            .select("created_at")
            .eq("order_id", order.id)
            .eq("to_status", "accepted")
            .order("created_at")
            .limit(1);
          const base = acc?.[0]?.created_at ?? order.created_at;
          const actual = (new Date(order.picked_up_at!).getTime() - new Date(base).getTime()) / 60000;
          // Features: prefer those stored at order placement (wait_time_logs.features).
          let features: number[] | null = null;
          const { data: wlRow } = await supabase
            .from("wait_time_logs")
            .select("predicted_minutes, features")
            .eq("order_id", order.id)
            .single();
          if (wlRow?.features && Array.isArray(wlRow.features) && wlRow.features.length > 0) {
            features = wlRow.features;
          } else {
            // Fallback: compute from the order's items.
            const { data: items } = await supabase
              .from("order_items")
              .select("menu_items(prep_time_estimate), modifiers")
              .eq("order_id", order.id);
            const featItems = (items ?? []).map((it: any) => ({
              prep_time_estimate: it?.menu_items?.prep_time_estimate ?? null,
              modifiers: it?.modifiers ?? {},
            }));
            const { data: busy } = await supabase.from("orders").select("created_at").eq("status", "in_prep");
            const t0 = new Date(order.created_at).getTime();
            const concurrent = (busy ?? []).filter((b: any) => new Date(b.created_at).getTime() <= t0).length;
            const { computeFeatures } = await import("@/lib/ml-waittime");
            features = computeFeatures({ created_at: order.created_at, items: featItems, concurrent_orders: concurrent });
          }
          if (actual > 0 && features && features.length > 0) {
            const m = await import("@/lib/ml-waittime-db");
            await m.addSample({ features, actual: Math.round(actual) });
            await m.autoTrainIfReady();
          }
          // Record actual + error on wait_time_logs (only when a row exists).
          if (wlRow) {
            if (wlRow.predicted_minutes) {
              await supabase.from("wait_time_logs").update({ actual_minutes: actual, error_minutes: Math.abs(Number(wlRow.predicted_minutes) - actual) }).eq("order_id", order.id);
            } else {
              await supabase.from("wait_time_logs").update({ actual_minutes: actual }).eq("order_id", order.id);
            }
          }
        } catch {
          // Offline: skip training sample and wait_time_logs update.
        }
      })().catch(() => {});
    }
  }, [order?.status]);

  useEffect(() => {
 if (!order) return;
 if (order.status !== "ready" && order.status !== "picked_up") return;
 toast(order.status === "ready" ? "Your order is ready for pickup!" : "Order picked up!");
 if (order.customer_id) {
 fetch("/api/push", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 userIds: [order.customer_id],
 payload: {
 title: `Order ${order.order_number} ${order.status}`,
 body: order.status === "ready" ? "Your order is ready for pickup!" : "Order picked up!",
 },
 }),
 }).catch(() => {});
 }
}, [order?.status]);

  const stepIndex = order ? STEPS.indexOf(order.status) : -1;

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-2xl">
        <p className="text-sm text-muted-foreground">Distinct Homeries</p>
        <h1 className="mt-3 text-[32px] font-normal">Track order</h1>
        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        {order ? (
          <Card className="mt-6 p-5">
            <p className="text-sm text-muted-foreground">Order number</p>
            <p className="text-lg font-normal">{order.order_number}</p>
            <p className="mt-2 text-sm">Status: {order.status}</p>
            <p className="mt-2 text-sm">Total: ₦{Number(order.total).toFixed(2)}</p>
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">Status timeline</p>
              <ol className="mt-2 space-y-2">
                {STEPS.map((s, i) => (
                  <li key={s} className={`text-sm ${i <= stepIndex ? "text-foreground" : "text-muted-foreground"}`}>
                    {i <= stepIndex ? "✓" : "○"} {s}
                  </li>
                ))}
              </ol>
            </div>
            {order.status === "ready" ? <p className="mt-4 text-sm text-foreground">Your order is ready for pickup.</p> : null}
            {order.status === "cancelled" ? <p className="mt-4 text-sm text-red-600">Order cancelled.</p> : null}
          </Card>
        ) : null}
        {notifications.length > 0 ? (
          <div className="mt-4 space-y-1">
            {notifications.map((n) => <p key={n.id} className="text-sm text-foreground">🔔 {n.message}</p>)}
          </div>
        ) : null}
      </div>
    </main>
  );
}
