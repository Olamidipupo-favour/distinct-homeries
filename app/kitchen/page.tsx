"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button } from "@/components/ui";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";
import { notifyNewOrder, notifyOrderAccepted } from "@/lib/push-triggers";

type Order = { id: string; order_number: string; status: string; total: number; customer_name: string | null; created_at: string; table_id: string | null; station: string | null; customer_id: string | null; payment_status: string | null };
type ItemRow = { id: string; order_id: string; menu_item_id: string; quantity: number; modifiers: any; menu_items: { name: string; prep_time_estimate: number | null } | null };

const COLUMNS: { key: string; statuses: string[]; title: string }[] = [
  { key: "incoming", statuses: ["placed"], title: "Incoming" },
  { key: "prep", statuses: ["accepted", "in_prep"], title: "In Prep" },
  { key: "ready", statuses: ["ready"], title: "Ready" },
];

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, ItemRow[]>>({});
  const [mute, setMute] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState("incoming");
  const [stations, setStations] = useState<string[]>([]);
  const [stationFilter, setStationFilter] = useState("All");
  const [kitchenSearch, setKitchenSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;
  const [transitioning, setTransitioning] = useState<string | null>(null);
  const [pickupTarget, setPickupTarget] = useState<Order | null>(null);
  const [pickupCode, setPickupCode] = useState("");
  const [showOverride, setShowOverride] = useState(false);
  const [overridePin, setOverridePin] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const seenIds = useRef<Set<string>>(new Set());

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: prof } = await supabase.from("user_profiles").select("location_id").eq("id", user.id).single();
    let locStations: string[] = [];
    if (prof?.location_id) {
      const { data: loc } = await supabase.from("locations").select("stations").eq("id", prof.location_id).single();
      if (loc?.stations) locStations = loc.stations.split(",").map((s: string) => s.trim()).filter(Boolean);
    }
    setStations(locStations);
    const { data } = await supabase
      .from("orders")
      .select("id,order_number,status,total,customer_name,created_at,table_id,station,customer_id,payment_status")
      .in("status", ["placed", "accepted", "in_prep", "ready"])
      .order("created_at", { ascending: true });
    const list = (data ?? []) as Order[];
    setOrders(list);
    const ids = list.map((o) => o.id);
    if (ids.length) {
      const { data: itemRows } = await supabase
        .from("order_items")
        .select("id,order_id,menu_item_id,quantity,unit_price,modifiers,menu_items(name,prep_time_estimate)")
        .in("order_id", ids);
      const map: Record<string, ItemRow[]> = {};
      for (const r of itemRows ?? []) {
        if (!map[r.order_id]) map[r.order_id] = [];
        map[r.order_id].push(r as unknown as ItemRow);
      }
      setItemsByOrder(map);
    }
  }
  useEffect(() => {
    load();
    const supabase = createClient();
    const channel = supabase
      .channel("kitchen-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("orders").select("order_number").eq("status", "placed");
      for (const o of data ?? []) await notifyNewOrder(o);
    })();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setMute(localStorage.getItem("dh-kitchen-muted") === "1");
      setIsMobile(window.matchMedia("(max-width: 768px)").matches);
    }
  }, []);

  useEffect(() => {
    if (mute) return;
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    for (const o of orders) {
      if (!seenIds.current.has(o.id)) {
        seenIds.current.add(o.id);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        osc.type = "sine";
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    }
  }, [orders, mute]);

  function waitingMin(o: Order) {
    if (!o.created_at) return 0;
    if (!now) return 0;
    return (now - new Date(o.created_at).getTime()) / 60000;
  }

  function cardClass(o: Order) {
    const w = waitingMin(o);
    if (w > 10) return "bg-red-50 border-red-300";
    if (w > 5) return "bg-amber-50 border-amber-300";
    return "";
  }

  function predictedReady(o: Order): number | null {
    const rows = itemsByOrder[o.id] ?? [];
    let mins = 0;
    for (const r of rows) {
      const pt = r.menu_items?.prep_time_estimate ?? 5;
      mins += pt * r.quantity;
    }
    if (o.status === "placed") return null;
    return Math.max(0, Math.round(mins));
  }

  async function transition(id: string, status: string) {
    setTransitioning(id);
    const supabase = createClient();
    const { data: o } = await supabase.from("orders").select("order_number,customer_id").eq("id", id).single();
    try {
      const { error } = await supabase.rpc("transition_order", { p_order_id: id, p_new_status: status, p_reason: null, p_user_id: null });
      if (error) { console.error(error); window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Transition failed: " + error.message } })); }
      else { await load(); }
    } catch (e: any) {
      console.error(e); window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Transition failed: " + (e?.message ?? e) } }));
    }
    if (status === "accepted" && o?.customer_id) {
      const { notifyOrderAccepted } = await import("@/lib/push-triggers");
      await notifyOrderAccepted({ order_number: o.order_number, customer_id: o.customer_id });
    }
    setTransitioning(null);
  }

  const CANCEL_REASONS = ["Out of stock", "Customer request", "Kitchen issue", "Wrong order", "Payment issue", "Other"];
  function openCancel(o: Order) { setCancelTarget(o); setCancelReason(""); }
  function openPickup(o: Order) { setPickupTarget(o); setPickupCode(""); setShowOverride(false); setOverridePin(""); }
  async function submitPickup() {
    if (!pickupTarget) return;
    setTransitioning(pickupTarget.id);
    const supabase = createClient();
    const { data: ok } = await supabase.rpc("verify_pickup_code", { p_order_id: pickupTarget.id, p_code: pickupCode, p_user_id: null });
    setTransitioning(null);
    if (ok) {
      await load();
      setPickupTarget(null);
      window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Picked up." } }));
    } else {
      setShowOverride(true);
      window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Invalid pickup code." } }));
    }
  }
  async function submitOverride() {
    if (!pickupTarget) return;
    const res = await fetch("/api/pickup/override", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: pickupTarget.id, pin: overridePin }) });
    if (!res.ok) { window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Invalid PIN." } })); return; }
    await load();
    setPickupTarget(null);
  }
  async function submitCancel() {
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (!reason || reason.length > 100) return;
    const supabase = createClient();
    try { await supabase.rpc("transition_order", { p_order_id: cancelTarget.id, p_new_status: "cancelled", p_reason: reason, p_user_id: null }); }
    catch (e) { console.error(e); }
    setCancelTarget(null);
  }

  const activeCol = COLUMNS.find((c) => c.key === activeTab) ?? COLUMNS[0];
  const visibleOrders = (stationFilter === "All" ? orders : orders.filter((o) => o.station === stationFilter))
    .filter((o) => statusFilter === "all" || o.payment_status === statusFilter)
    .filter((o) => !kitchenSearch.trim() || o.order_number.toLowerCase().includes(kitchenSearch.trim().toLowerCase()) || o.id.includes(kitchenSearch.trim()));

  return (
    <DashboardShell>
      <main className="min-h-screen bg-background px-6 py-10 text-foreground">
        <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="mt-3 text-[32px] font-normal">Kitchen</h1>
          </div>
          <div className="flex items-center gap-2">
            {isMobile ? (
              <div className="flex gap-1">
                {COLUMNS.map((c) => (
                  <button key={c.key} type="button" onClick={() => setActiveTab(c.key)} className={`rounded px-3 py-1 text-sm ${activeTab === c.key ? "bg-brand text-background" : "bg-card text-muted-foreground"}`}>{c.title}</button>
                ))}
              </div>
            ) : null}
            <Button size="sm" variant="secondary" onClick={() => { const v = !mute; setMute(v); localStorage.setItem("dh-kitchen-muted", v ? "1" : "0"); }}>{mute ? "Unmute" : "Mute"}</Button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input className="rounded-lg border border-border px-3 py-1 text-sm" placeholder="Filter by order number/id" value={kitchenSearch} onChange={(e) => setKitchenSearch(e.target.value)} />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-border px-3 py-1 text-sm">
            <option value="all">All payment</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
          </select>
        </div>
        {stations.length > 0 ? (
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Station:</span>
            <select value={stationFilter} onChange={(e) => setStationFilter(e.target.value)} className="rounded-lg border border-border px-3 py-1 text-sm">
              <option value="All">All</option>
              {stations.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        ) : null}
        <div className={isMobile ? "mt-8" : "mt-6 grid gap-4 md:grid-cols-3"}>
          {!isMobile ? COLUMNS.map((col) => (
            <div key={col.key}>
              <h2 className="mb-3 text-lg font-normal">{col.title}</h2>
              <div className="space-y-4">
                {visibleOrders.filter((o) => col.statuses.includes(o.status)).map((o) => (
                  <OrderCard key={o.id} o={o} items={itemsByOrder[o.id] ?? []} cardClass={cardClass(o)} waitingMin={Math.round(waitingMin(o))} predicted={predictedReady(o)} transition={transition} cancel={openCancel} transitioning={transitioning} openPickup={openPickup} />
                ))}
                {visibleOrders.filter((o) => col.statuses.includes(o.status)).length === 0 ? <p className="text-sm text-muted-foreground">No orders.</p> : null}
              </div>
            </div>
          )) : (
            <div>
              <h2 className="mb-3 text-lg font-normal">{activeCol.title}</h2>
              <div className="space-y-4">
                {visibleOrders.filter((o) => activeCol.statuses.includes(o.status)).map((o) => (
                  <OrderCard key={o.id} o={o} items={itemsByOrder[o.id] ?? []} cardClass={cardClass(o)} waitingMin={Math.round(waitingMin(o))} predicted={predictedReady(o)} transition={transition} cancel={openCancel} transitioning={transitioning} openPickup={openPickup} />
                ))}
                {visibleOrders.filter((o) => activeCol.statuses.includes(o.status)).length === 0 ? <p className="text-sm text-muted-foreground">No orders.</p> : null}
              </div>
            </div>
          )}
        </div>
      </div>
        {pickupTarget ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={() => setPickupTarget(null)}>
            <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-lg font-medium">Pickup verification — #{pickupTarget.order_number}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Enter the customer's pickup code.</p>
              <input className="mt-4 w-full rounded-lg border border-border px-3 py-2 text-sm" placeholder="Pickup code" value={pickupCode} onChange={(e) => setPickupCode(e.target.value)} />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setPickupTarget(null)}>Back</Button>
                <Button onClick={submitPickup} disabled={!pickupCode.trim() || transitioning === pickupTarget.id}>{transitioning === pickupTarget.id ? "..." : "Verify"}</Button>
              </div>
              {showOverride ? (
                <div className="mt-4 border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground">Too many failed attempts. Enter manager override code.</p>
                  <input className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-sm" placeholder="Manager code" value={overridePin} onChange={(e) => setOverridePin(e.target.value)} />
                  <Button className="mt-2" onClick={submitOverride}>Override</Button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
        {pickupTarget ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={() => setPickupTarget(null)}>
            <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-lg font-medium">Pickup verification — #{pickupTarget.order_number}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Enter the customer's pickup code.</p>
              <input className="mt-4 w-full rounded-lg border border-border px-3 py-2 text-sm" placeholder="Pickup code" value={pickupCode} onChange={(e) => setPickupCode(e.target.value)} />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setPickupTarget(null)}>Back</Button>
                <Button onClick={submitPickup} disabled={!pickupCode.trim() || transitioning === pickupTarget.id}>{transitioning === pickupTarget.id ? "..." : "Verify"}</Button>
              </div>
              {showOverride ? (
                <div className="mt-4 border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground">Too many failed attempts. Enter manager override code.</p>
                  <input className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-sm" placeholder="Manager code" value={overridePin} onChange={(e) => setOverridePin(e.target.value)} />
                  <Button className="mt-2" onClick={submitOverride}>Override</Button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
        {cancelTarget ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" onClick={() => setCancelTarget(null)}>
            <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-lg font-medium">Cancel order #{cancelTarget.order_number}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Pick a reason or type your own (1-100 chars). Logged for audit.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {CANCEL_REASONS.map((r) => (
                  <button key={r} type="button" onClick={() => setCancelReason(r)}
                    className={`rounded-full border px-3 py-1 text-sm ${cancelReason === r ? "border-brand bg-brand text-white" : "border-border bg-background text-foreground"}`}>
                    {r}
                  </button>
                ))}
              </div>
              <textarea className="mt-4 w-full rounded-lg border border-border p-3 text-sm" rows={3} maxLength={100}
                placeholder="Reason..." value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setCancelTarget(null)}>Back</Button>
                <Button onClick={submitCancel} disabled={!cancelReason.trim() || cancelReason.trim().length > 100}>Confirm cancel</Button>
              </div>
            </div>
          </div>
        ) : null}
    </main>
    </DashboardShell>
  );
}

function OrderCard({ o, items, cardClass, waitingMin, predicted, transition, cancel, transitioning, openPickup }: {
  o: Order;
  items: ItemRow[];
  cardClass: string;
  waitingMin: number;
  predicted: number | null;
  transition: (id: string, status: string) => void;
  cancel: (o: Order) => void;
  transitioning: string | null;
  openPickup: (o: Order) => void;
}) {
  return (
    <Card className={`p-4 border-2 ${cardClass}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-foreground">{o.order_number}</p>
        <p className="text-xs text-muted-foreground">Table: {o.table_id ?? "—"}</p>
      </div>
      {o.customer_name ? <p className="text-xs text-muted-foreground">{o.customer_name}</p> : null}
      <p className={`text-xs font-medium ${o.payment_status === "paid" ? "text-green-600" : "text-amber-600"}`}>{o.payment_status ?? "unpaid"}</p>
      <ul className="mt-2 space-y-1">
        {items.map((r) => (
          <li key={r.id} className="text-sm text-foreground">
            {r.quantity} × {r.menu_items?.name ?? "?"}
            {r.modifiers && typeof r.modifiers === "object" && r.modifiers.note ? ` (${r.modifiers.note})` : ""}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Waiting: {Math.round(waitingMin)} min</p>
      {predicted !== null ? <p className="text-xs text-muted-foreground">Predicted ready: ~{predicted} min</p> : null}
      {o.status === "placed" ? (
        <Button size="sm" className="mt-2" disabled={transitioning === o.id} onClick={() => transition(o.id, "accepted")}>{transitioning === o.id ? "..." : "Accept"}</Button>
      ) : null}
      {o.status === "accepted" ? (
        <Button size="sm" className="mt-2" disabled={transitioning === o.id} onClick={() => transition(o.id, "in_prep")}>{transitioning === o.id ? "..." : "Start Prep"}</Button>
      ) : null}
      {o.status === "in_prep" ? (
        <Button size="sm" className="mt-2" disabled={transitioning === o.id} onClick={() => transition(o.id, "ready")}>{transitioning === o.id ? "..." : "Mark Ready"}</Button>
      ) : null}
      {o.status === "ready" ? (
        <Button size="sm" variant="secondary" className="mt-2" onClick={() => openPickup(o)}>Picked Up</Button>
      ) : null}
      {o.status !== "picked_up" ? (
        <Button size="sm" variant="ghost" className="mt-1" onClick={() => cancel(o)}>Cancel</Button>
      ) : null}
    </Card>
  );
}
