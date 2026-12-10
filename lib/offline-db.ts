import Dexie, { Table } from "dexie";

interface OfflineOrder {
  id?: string;
  order_number: string;
  total: number;
  created_at: string;
  lines: { item_id: string; qty: number; unit_price: number }[];
}

class DistinctDB extends Dexie {
  orders!: Table<OfflineOrder, string>;

  constructor() {
    super("distinct-homeries-qr");
    this.version(1).stores({ orders: "id, order_number, created_at" });
  }
}

const db = new DistinctDB();
export default db;
