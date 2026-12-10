"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, Button } from "@/components/ui";
import db from "@/lib/offline-db";
import { enqueueOfflineOrder } from "@/lib/offline-sync";
import { notifyOrderPlaced } from "@/lib/push-triggers";
import { InstallPrompt } from "@/components/install-prompt";
import { toast } from "@/lib/toast";
import { NotificationPrompt } from "@/components/notification-prompt";
import { shouldShowNotificationPrompt } from "@/lib/push-prompt";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  image_url: string | null;
  prep_time_estimate: number | null;
};

type CartLine = {
  item: MenuItem;
  qty: number;
  modifiers: string;
};

type OrderInfo = {
  id?: string;
  order_number: string;
  estimatedWaitMin: number;
  total?: number;
};

export default function QrOrderPage({ locationId, tableId }: { locationId: string; tableId: string }) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  
const hydratedRef = useRef(false);
const initialSaveSkipped = useRef(false);
useEffect(() => {
 try {
 const raw = localStorage.getItem("dh-qr-cart");
 if (raw) {
 const parsed = JSON.parse(raw);
 if (Array.isArray(parsed) && parsed.every((l: any) => l && l.item && l.item.id)) setCart(parsed as CartLine[]);
 }
 } catch {}
 hydratedRef.current = true;
}, []);
useEffect(() => {
 if (!hydratedRef.current) return;
 if (!initialSaveSkipped.current) { initialSaveSkipped.current = true; return; }
 try {
 localStorage.setItem("dh-qr-cart", JSON.stringify(cart));
 } catch {}
}, [cart]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<string>("All");
  const [customerName, setCustomerName] = useState("");
const [customerId, setCustomerId] = useState<string | null>(null);
const [loggedIn, setLoggedIn] = useState(false);

const [forSomeoneElse, setForSomeoneElse] = useState(false);
const [payNow, setPayNow] = useState(true);
  const [phone, setPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderInfo | null>(null);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const [{ data: base }, { data: loc }, ovRes, { data: { user } }] = await Promise.all([
        supabase.from("menu_items").select("id,name,description,price,category,image_url,prep_time_estimate,location_id").is("location_id", null).eq("available", true).order("created_at", { ascending: true }),
        supabase.from("menu_items").select("id,name,description,price,category,image_url,prep_time_estimate,location_id").eq("location_id", locationId).eq("available", true).order("created_at", { ascending: true }),
        supabase.from("menu_item_overrides").select("menu_item_id,price,available,prep_time_estimate").eq("location_id", locationId),
      supabase.auth.getUser(),
      ]);
setLoggedIn(!!user);
      if (user) setCustomerId(user.id);
      if (user?.user_metadata?.full_name) setCustomerName(String(user.user_metadata.full_name));
      const ovRows = ovRes.error ? [] : (ovRes.data ?? []);
      const overrides = new Map<string, any>();
      for (const o of ovRows ?? []) overrides.set((o as any).menu_item_id, o);
      const merged: MenuItem[] = [];
      for (const it of [...(base ?? []), ...(loc ?? [])] as any[]) {
        const ov = overrides.get(it.id);
        const available = ov?.available ?? it.available ?? true;
        if (!available) continue;
        merged.push({
          id: it.id,
          name: it.name,
          description: it.description,
          price: ov?.price != null ? Number(ov.price) : Number(it.price),
          category: it.category,
          image_url: it.image_url,
          prep_time_estimate: ov?.prep_time_estimate != null ? Number(ov.prep_time_estimate) : it.prep_time_estimate,
        });
      }
      setItems(merged);
if (user?.user_metadata?.full_name) setCustomerName(String(user.user_metadata.full_name));
    })().catch(() => {});
  }, [locationId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const i of items) if (i.category) set.add(i.category);
    return ["All", ...Array.from(set)];
  }, [items]);

  const visibleItems = activeCat === "All" ? items : items.filter((i) => i.category === activeCat);

  const totalQty = cart.reduce((s, l) => s + (l?.qty ?? 0), 0);
  const subtotal = cart.reduce((s, l) => s + (l?.item ? l.qty * Number(l.item.price) : 0), 0);

  function addToCart(item: MenuItem) {
    if (totalQty >= 20) { toast("Cart limit reached (20 items)."); return; }
 toast(`${item.name} added to cart`);
    setCart((c) => {
      const existing = c.find((l) => l.item.id === item.id);
      if (existing) {
        if (existing.qty >= 20) return c;
        return c.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...c, { item, qty: 1, modifiers: "" }];
    });
  }

  function changeQty(line: CartLine, delta: number) {
    setCart((c) =>
      c
        .map((l) => (l.item.id === line.item.id ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  }

  function removeLine(line: CartLine) {
    setCart((c) => c.filter((l) => l.item.id !== line.item.id));
  }

  async function placeOrder() {
    setError(null);
    if (cart.length === 0) { setError("Cart is empty."); return; }
    if ((!loggedIn || forSomeoneElse) && !customerName.trim()) { setError("Name is required."); return; }
    if (customerName.trim().length > 50) { setError("Name must be 50 characters or fewer."); return; }
    if (loggedIn) {
      const sup = createClient();
      const { data: { user } } = await sup.auth.getUser();
      if (user?.user_metadata?.full_name) {
        if (String(user.user_metadata.full_name).length > 50) { setError("Name must be 50 characters or fewer."); return; }
      }
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      // Offline: save the order draft to IndexedDB with a local order number, queue it for sync.
      const waitMin = cart.reduce((s, l) => s + (l.item.prep_time_estimate ?? 5) * l.qty, 0) || 5;
      const localNum = await enqueueOfflineOrder({
        total: subtotal,
        lines: cart.map((l) => ({ item_id: l.item.id, qty: l.qty, unit_price: Number(l.item.price) })),
        customer_name: customerName.trim(),
        location_id: locationId,
        table_id: tableId,
      });
      setOrder({ order_number: localNum, estimatedWaitMin: waitMin, total: subtotal });
      setCart([]);
      setCustomerName("");
      return;
    }
    setPlacing(true);
    const supabase = createClient();
    try {
      const { data: loc } = await supabase.from("locations").select("code,stations").eq("id", locationId).single();
      let maxSeq = 0;
      const { data: orders } = await supabase
        .from("orders")
        .select("order_number")
        .eq("location_id", locationId);
      for (const o of orders ?? []) {
        const m = /DH-[^-]+-(\d+)$/.exec(o.order_number ?? "");
        if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10));
      }
      const seq = maxSeq + 1;
      const orderNumber = `DH-${loc?.code ?? "DH"}-${String(seq).padStart(3, "0")}`;

      const { data: orderData, error: orderErr } = await supabase
        .from("orders")
        .insert({
          location_id: locationId,
          table_id: tableId,
          customer_name: customerName.trim() || null,
          customer_id: customerId,
          status: "placed",
          total: subtotal,
          tax: 0,
          discount: 0,
          payment_status: "unpaid",
          station: (loc?.stations ?? "").split(",")[0]?.trim() || null,
          order_number: orderNumber,
        })
        .select()
        .single();
      if (orderErr || !orderData) throw orderErr?.message ?? "Order insert failed";

      for (const line of cart) {
        const { error: itemErr } = await supabase.from("order_items").insert({
          order_id: orderData.id,
          menu_item_id: line.item.id,
          quantity: line.qty,
          unit_price: Number(line.item.price),
          modifiers: line.modifiers.trim() ? { note: line.modifiers.trim() } : {},
        });
        if (itemErr) throw itemErr.message;
      }

      await db.orders.put({
        id: orderData.id,
        order_number: orderNumber,
        total: subtotal,
        created_at: new Date().toISOString(),
        lines: cart.map((l) => ({ item_id: l.item.id, qty: l.qty, unit_price: Number(l.item.price) })),
      });

      // ML wait-time model: store features + predicted minutes (fallback if model not trained)
      const { computeFeatures, fallbackEstimate } = await import("@/lib/ml-waittime");
      const supabaseC = createClient();
      const { data: busy } = await supabaseC.from("orders").select("created_at").eq("status", "in_prep");
      const t0 = new Date(orderData.created_at).getTime();
      const concurrent = (busy ?? []).filter((b: any) => new Date(b.created_at).getTime() <= t0).length;
      const features = computeFeatures({
        created_at: orderData.created_at,
        items: cart.map((l) => ({ prep_time_estimate: l.item.prep_time_estimate ?? null, modifiers: {} })),
        concurrent_orders: concurrent,
      });
      const predicted = await import("@/lib/ml-waittime").then((m) => m.predict(features)).catch(() => null) ?? null;
      const predictedMinutes = predicted ?? fallbackEstimate({ items: cart.map((l) => ({ prep_time_estimate: l.item.prep_time_estimate ?? null })) });
      const { error: wlErr } = await supabase.from("wait_time_logs").insert({
        order_id: orderData.id,
        predicted_minutes: predictedMinutes,
        features: features,
      });
      if (wlErr) console.warn(wlErr.message);

      // Push trigger: order placed -> customer (if linked).
      if (orderData.customer_id) {
        import("@/lib/push-triggers").then((m) => m.notifyOrderPlaced({ order_number: orderNumber, customer_id: orderData.customer_id, estimatedWaitMin: predictedMinutes ?? null }));
      }

      const waitMin = cart.reduce((s, l) => s + (l.item.prep_time_estimate ?? 5) * l.qty, 0) || 5;
      // Prefer model prediction when the trained model is usable (MAE <= 10 min).
      setOrder({ id: orderData.id, order_number: orderNumber, estimatedWaitMin: predicted ?? waitMin, total: subtotal });
 if (payNow) window.location.href = `/checkout?order=${orderNumber}`;
      setCart([]);
      setCustomerName("");
      setPhone("");
    } catch (e: any) {
      setError(e?.message ?? "Failed to place order.");
    } finally {
      setPlacing(false);
    }
  }

  if (order) {
    return (
      <main className="min-h-screen bg-background px-6 py-12 text-foreground">
        <div className="mx-auto max-w-md">
          {shouldShowNotificationPrompt() ? <NotificationPrompt /> : null}
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl">✓</div>
            <h1 className="mt-4 text-[28px] font-normal">Order placed</h1>
            <p className="mt-2 text-sm text-muted-foreground">Order number</p>
            <p className="mt-1 text-xl font-semibold text-foreground">{order.order_number}</p>
            <p className="mt-4 text-sm">Estimated wait: <span className="font-medium">{order.estimatedWaitMin} min</span></p>
            <a href={`/orders?order=${order.order_number}`} className="mt-6 block w-full rounded-lg bg-brand px-4 py-2 text-sm text-white">Track order</a>
 {order.id ? (
 <button type="button" onClick={async () => {
 const supabase = createClient();
 const { data: { user } } = await supabase.auth.getUser();
 const res = await fetch("/api/flutterwave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tx_ref: order.order_number, amount: order.total ?? 0, currency: "NGN", redirect_url: window.location.origin + "/orders?order=" + order.order_number, customer: { email: user?.email ?? "guest@distinct-homeries.com", name: user?.user_metadata?.full_name ?? "Guest" }, meta: { order_id: order.id } }) });
 const data = await res.json();
 if (data?.link) window.location.href = data.link;
 else toast(data?.error ?? "Payment unavailable");
 }} className="mt-3 block w-full rounded-lg border border-border px-4 py-2 text-sm text-foreground">Pay now</button>
 ) : null}
            {loggedIn ? null : (
 <a href="/signup" className="mt-3 block text-sm text-muted-foreground underline underline-offset-4">Create account to track orders</a>
 )}
          </Card>
        </div>
        <button type="button" onClick={() => setCartOpen(true)} className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg">
 🛒
 {totalQty > 0 ? <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs">{totalQty}</span> : null}
 </button>
 <InstallPrompt />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-4xl">
        <h1 className="mt-3 text-[32px] font-normal">Menu</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tap items to add to cart.</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCat(c)}
              className={`rounded-full border px-4 py-1 text-sm ${activeCat === c ? "border-brand bg-brand/10 text-brand" : "border-border bg-card text-muted-foreground"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((it) => (
            <Card key={it.id} className="overflow-hidden p-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
              {it.image_url ? (
                <img src={it.image_url} alt={it.name} className="h-40 w-full object-cover" loading="lazy" />
              ) : (
                <div className="flex h-40 w-full items-center justify-center bg-muted text-3xl text-muted-foreground">🍽️</div>
              )}
              <div className="p-5">
              <h3 className="text-lg font-normal">{it.name}</h3>
              {it.description ? <p className="mt-1 text-sm text-muted-foreground">{it.description}</p> : null}
              <p className="mt-2 text-sm text-foreground">₦{Number(it.price).toFixed(2)}</p>
              {it.prep_time_estimate ? <p className="text-xs text-muted-foreground">~{it.prep_time_estimate} min</p> : null}
              {(() => {
 const line = cart.find((l) => l?.item?.id === it.id);
 if (!line) return <Button className="mt-3" size="sm" onClick={() => addToCart(it)} disabled={totalQty >= 20}>Add to cart</Button>;
 return (
 <div className="mt-3 flex items-center gap-2">
 <Button size="sm" variant="ghost" onClick={() => changeQty(line, -1)}>-</Button>
 <span className="text-sm">{line.qty}</span>
 <Button size="sm" variant="ghost" onClick={() => changeQty(line, 1)} disabled={line.qty >= 20}>+</Button>
 </div>
 );
 })()}
              </div>
            </Card>
          ))}
          {visibleItems.length === 0 ? <p className="text-sm text-muted-foreground">No items available.</p> : null}
        </div>

        {cartOpen ? (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div className="absolute inset-0 bg-black/40" onClick={() => setCartOpen(false)} />
            <div className="absolute right-0 top-0 h-full w-full max-w-sm bg-card p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-[22px] font-normal">Cart</h2>
                <Button size="sm" variant="ghost" onClick={() => setCartOpen(false)}>Close</Button>
              </div>
              <div className="mt-4 space-y-4">
                {cart.map((l) => (
                  <div key={l.item.id} className="rounded border border-border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-foreground">{l.item.name} × {l.qty}</p>
                      <Button size="sm" variant="ghost" onClick={() => changeQty(l, -1)}>-</Button>
                      <Button size="sm" variant="ghost" onClick={() => changeQty(l, 1)} disabled={l.qty >= 20}>+</Button>
                    </div>
                    <input
                      className="mt-2 w-full rounded-lg border border-border px-3 py-1 text-sm"
                      placeholder="Modifiers (e.g. extra pepper), ≤50 chars"
                      maxLength={50}
                      value={l.modifiers}
                      onChange={(e) => setCart((c) => c.map((x) => (x.item.id === l.item.id ? { ...x, modifiers: e.target.value } : x)))}
                    />
                    <p className="mt-1 text-sm text-muted-foreground">₦{(Number(l.item.price) * l.qty).toFixed(2)}</p>
                  </div>
                ))}
                {cart.length === 0 ? <p className="text-sm text-muted-foreground">Cart is empty.</p> : null}
              </div>
              <div className="mt-6">
                <p className="text-sm text-muted-foreground">Subtotal: ₦{subtotal.toFixed(2)}</p>
                <Button className="mt-3 w-full" variant="secondary" onClick={() => setCartOpen(false)}>Add more items</Button>
 <Button className="mt-3 w-full" disabled={cart.length === 0} onClick={() => setCartOpen(false)}>Close cart</Button>
              </div>
            </div>
          </div>
        ) : null}

        <Card className="mt-8 p-5">
          <h2 className="text-[20px] font-normal">Place order</h2>
          <div className="mt-4 space-y-4">
            {(!loggedIn || forSomeoneElse) ? (
              <input
                className="w-full rounded-lg border border-border px-3 py-1 text-sm"
                placeholder="Your name (required)"
                maxLength={50}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            ) : null}

            {loggedIn ? (
              <div className="flex items-center gap-2 text-sm">
                <input id="forSomeoneElse" type="checkbox" checked={forSomeoneElse} onChange={(e) => setForSomeoneElse(e.target.checked)} className="h-4 w-4" />
                <label htmlFor="forSomeoneElse" className="text-muted-foreground">This order is for someone else</label>
              </div>
            ) : null}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={payNow} onChange={(e) => setPayNow(e.target.checked)} className="h-4 w-4" />
              Pay now
            </label>
            <p className="text-sm text-muted-foreground">Cart: {totalQty} items, subtotal ₦{subtotal.toFixed(2)}.</p>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button disabled={cart.length === 0 || totalQty > 20 || placing} onClick={placeOrder}>
              {placing ? "Placing..." : "Place order"}
            </Button>
          </div>
        </Card>
        <button type="button" onClick={() => setCartOpen(true)} className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg">
 🛒
 {totalQty > 0 ? <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs">{totalQty}</span> : null}
 </button>
 <InstallPrompt />
      </div>
    </main>
  );
}
