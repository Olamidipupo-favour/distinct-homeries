import db, { OfflineOrderRow } from "./offline-sync-db";
import { createClient } from "./supabase/client";

export interface OfflineOrderDraft {
  total: number;
  created_at?: string;
  status?: string;
  lines?: { item_id: string; qty: number; unit_price: number }[];
  order_number?: string;
  customer_name?: string | null;
  phone?: string | null;
  location_id?: string | null;
  table_id?: string | null;
}

// Save an order draft locally (local sequential order number) and queue it for sync.
export async function enqueueOfflineOrder(draft: OfflineOrderDraft): Promise<string> {
  let num = draft.order_number;
  if (!num) {
    const count = await db.offline_orders.count();
    num = `DH-OFF-${String(count + 1).padStart(3, "0")}`;
  }
  const row: OfflineOrderRow = {
    id: crypto.randomUUID(),
    order_number: num,
    total: draft.total,
    created_at: draft.created_at ?? new Date().toISOString(),
    status: draft.status ?? "placed",
    lines: draft.lines ?? [],
    synced: false,
    location_id: draft.location_id ?? null,
    table_id: draft.table_id ?? null,
    customer_name: draft.customer_name ?? null,
    phone: draft.phone ?? null,
  };
  await db.offline_orders.put(row);
  await db.sync_queue.add({
    id: crypto.randomUUID(),
    type: "order",
    payload: row,
    timestamp: Date.now(),
    retry_count: 0,
  });
  return num;
}

// Push queued orders to Supabase. On duplicate order_number: merge by timestamp, keep latest.
export async function syncPending(): Promise<void> {
  const items = await db.sync_queue.toArray();
  for (const item of items) {
    if (item.type !== "order") continue;
    try {
      const supabase = createClient();
      const { data: existing } = await supabase
        .from("orders")
        .select("id, order_number, total, created_at")
        .eq("order_number", item.payload.order_number)
        .maybeSingle();
      if (!existing) {
        const { data: inserted } = await supabase
          .from("orders")
          .insert({
            order_number: item.payload.order_number,
            total: item.payload.total,
            status: item.payload.status,
            created_at: item.payload.created_at,
            location_id: item.payload.location_id ?? null,
            table_id: item.payload.table_id ?? null,
            customer_name: item.payload.customer_name ?? null,
            phone: item.payload.phone ?? null,
          })
          .select()
          .single();
        if (inserted) {
          await db.offline_orders.update(item.payload.id, { id: inserted.id, synced: true });
        }
      } else {
        // Conflict: duplicate order number. Merge by timestamp, keep latest.
        const local = await db.offline_orders.get(item.payload.id);
        if (local && local.created_at > String(existing.created_at)) {
          await supabase.from("orders").update({ total: local.total, created_at: local.created_at }).eq("id", existing.id);
          await db.offline_orders.update(item.payload.id, { id: existing.id, synced: true });
        }
      }
      await db.sync_queue.delete(item.id);
    } catch {
      // keep for retry
      item.retry_count++;
      await db.sync_queue.put(item);
    }
  }
}

// Cache all available menu items into IndexedDB (cached_menu).
export async function cacheMenuAll(): Promise<void> {
  const supabase = createClient();
  const { data } = await supabase
    .from("menu_items")
    .select("id, location_id, name, price, prep_time_estimate, available, updated_at");
  for (const m of data ?? []) {
    await db.cached_menu.put(m);
  }
}

// Cache menu items for a location into IndexedDB.
export async function cacheMenu(locationId: string): Promise<void> {
  const supabase = createClient();
  const { data } = await supabase
    .from("menu_items")
    .select("id, location_id, name, price, prep_time_estimate, available, updated_at")
    .eq("location_id", locationId);
  for (const m of data ?? []) {
    await db.cached_menu.put(m);
  }
}

// Offline data older than 1 hour: remove (refetch on reconnect).
export async function cleanupStaleOffline(): Promise<void> {
  const cutoff = Date.now() - 60 * 60 * 1000;
  const q = await db.sync_queue.toArray();
  for (const item of q) {
    if (item.timestamp < cutoff) await db.sync_queue.delete(item.id);
  }
  const queuedIds = new Set((await db.sync_queue.toArray()).map((i) => i.payload.id));
  const rows = await db.offline_orders.toArray();
  for (const row of rows) {
    if (Date.now() - new Date(row.created_at).getTime() > 60 * 60 * 1000 && !queuedIds.has(row.id)) await db.offline_orders.delete(row.id);
  }
}

// Register online listener: push queued sync, clean stale data.
export function startOfflineSync() {
  if (typeof window === "undefined") return;
  window.addEventListener("online", async () => {
    await syncPending();
    await cleanupStaleOffline();
  });
}
