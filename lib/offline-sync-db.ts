import Dexie, { Table } from "dexie";

export interface OfflineOrderRow {
  id: string;
  order_number: string;
  total: number;
  created_at: string;
  status: string;
  lines: { item_id: string; qty: number; unit_price: number }[];
  synced: boolean;
  location_id: string | null;
  table_id: string | null;
  customer_name: string | null;
  phone: string | null;
}

export interface CachedMenuItem {
  id: string;
  location_id: string;
  name: string;
  price: number;
  prep_time_estimate: number | null;
  available: boolean;
  updated_at: string;
}

export interface SyncQueueItem {
  id: string;
  type: "order";
  payload: OfflineOrderRow;
  timestamp: number;
  retry_count: number;
}

class OfflineSyncDB extends Dexie {
  offline_orders!: Table<OfflineOrderRow, string>;
  cached_menu!: Table<CachedMenuItem, string>;
  sync_queue!: Table<SyncQueueItem, string>;

  constructor() {
    super("distinct-offline-sync");
    this.version(1).stores({
      offline_orders: "id, order_number",
      cached_menu: "id, location_id",
      sync_queue: "id",
    });
  }
}

const db = new OfflineSyncDB();
export default db;
