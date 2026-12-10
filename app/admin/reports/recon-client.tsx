"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Card, Button, Input } from "@/components/ui";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";

type Summary = {
  total: number;
  refunds: number;
  net: number;
  orders: number;
  avg: number;
  byMethod: Record<string, number>;
  byCashier: Record<string, number>;
  cash: number;
};

export default function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [cashDrawer, setCashDrawer] = useState("");
  const [loading, setLoading] = useState(false);

  async function run() {
    if (!from || !to) { toast("Select a start and end date."); return; }
    if (from > to) { toast("Start date must be before end date."); return; }
    setLoading(true);
    const supabase = createClient();
    const locCookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
    const locationId = decodeURIComponent(locCookie);
    let ordersQ = supabase
      .from("orders")
      .select("id,total,status,location_id")
      .gte("created_at", `${from}T00:00:00`)
      .lte("created_at", `${to}T23:59:59.999`);
    if (locationId) ordersQ = ordersQ.eq("location_id", locationId);
    const { data: orders } = await ordersQ;
    const validOrders = (orders ?? []).filter((o: any) => o.status !== "cancelled");
    const orderIds = validOrders.map((o: any) => o.id);
    const { data: pays } = await supabase
      .from("payments")
      .select("method,amount,cashier_id")
      .in("order_id", orderIds.length ? orderIds : ["00000000-0000-0000-0000-000000000000"]);

    const byMethod: Record<string, number> = {};
    const byCashier: Record<string, number> = {};
    let total = 0;
    let refunds = 0;
    for (const p of pays ?? []) {
      const amt = Number(p.amount);
      if (amt < 0) { refunds += -amt; continue; }
      byMethod[p.method] = (byMethod[p.method] ?? 0) + amt;
      total += amt;
      if (p.cashier_id) {
        const { data: prof } = await supabase.from("user_profiles").select("full_name").eq("id", p.cashier_id).maybeSingle();
        const n = prof?.full_name ?? "Unknown cashier";
        byCashier[n] = (byCashier[n] ?? 0) + amt;
      }
    }
    const net = total - refunds;
    const count = validOrders.length;
    setSummary({ total, refunds, net, orders: count, avg: count ? net / count : 0, byMethod, byCashier, cash: byMethod["cash"] ?? 0 });
    setLoading(false);
  }

  function exportCsv() {
    if (!summary) return;
    const rows = [
      ["Report", `${from} to ${to}`],
      ["Gross sales", summary.total.toFixed(2)],
      ["Refunds", summary.refunds.toFixed(2)],
      ["Net sales", summary.net.toFixed(2)],
      ["Orders", String(summary.orders)],
      ["Average order value", summary.avg.toFixed(2)],
      [],
      ["Payment method", "Amount"],
      ...Object.entries(summary.byMethod).map(([m, v]) => [m, v.toFixed(2)]),
      [],
      ["Cashier", "Amount"],
      ...Object.entries(summary.byCashier).map(([n, v]) => [n, v.toFixed(2)]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `report-${from}-to-${to}.csv`;
    a.click();
    toast("CSV exported.");
  }

  const drawer = cashDrawer === "" ? null : Number(cashDrawer);
  const diff = summary && drawer !== null && Number.isFinite(drawer) ? drawer - summary.cash : null;

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl">
        <h1 className="mt-3 text-[32px] font-normal">Reports</h1>
        <p className="mt-2 text-sm text-muted-foreground">Finance overview for any date range — sales, payments, refunds, and cash reconciliation.</p>

        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div className="w-44"><Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="w-44"><Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <Button size="sm" onClick={run} disabled={loading}>{loading ? "Running…" : "Run report"}</Button>
          {summary ? <Button size="sm" variant="secondary" onClick={exportCsv}>Export CSV</Button> : null}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/pos/manual-sale" className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted">Manual cash sale</Link>
          <Link href="/admin/audit" className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted">Manual entries / audit</Link>
          <Link href="/admin/staff-time" className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-muted">Staff time</Link>
        </div>

        {!summary ? (
          <div className="mt-8">
            <EmptyState icon={<NavIcon name="scale" />} title="No report yet" description="Choose a date range and run a report to see your finance summary." />
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <Card className="p-4"><p className="text-sm text-muted-foreground">Gross sales</p><p className="mt-1 text-2xl font-semibold">₦{summary.total.toFixed(2)}</p></Card>
              <Card className="p-4"><p className="text-sm text-muted-foreground">Refunds</p><p className="mt-1 text-2xl font-semibold">₦{summary.refunds.toFixed(2)}</p></Card>
              <Card className="p-4"><p className="text-sm text-muted-foreground">Net sales</p><p className="mt-1 text-2xl font-semibold">₦{summary.net.toFixed(2)}</p></Card>
              <Card className="p-4"><p className="text-sm text-muted-foreground">Orders</p><p className="mt-1 text-2xl font-semibold">{summary.orders}</p></Card>
              <Card className="p-4"><p className="text-sm text-muted-foreground">Avg order</p><p className="mt-1 text-2xl font-semibold">₦{summary.avg.toFixed(2)}</p></Card>
              <Card className="p-4"><p className="text-sm text-muted-foreground">Cash recorded</p><p className="mt-1 text-2xl font-semibold">₦{summary.cash.toFixed(2)}</p></Card>
            </div>

            <Card className="p-5">
              <h2 className="text-lg font-semibold">Cash drawer reconciliation</h2>
              <p className="mt-1 text-sm text-muted-foreground">Count the physical cash drawer and compare it to recorded cash payments.</p>
              <div className="mt-3 max-w-xs">
                <Input label="Cash in drawer (₦)" type="number" step="0.01" value={cashDrawer} onChange={(e) => setCashDrawer(e.target.value)} />
              </div>
              {diff !== null ? (
                <p className={`mt-3 text-sm ${diff === 0 ? "text-green-700" : "text-red-600"}`}>
                  {diff === 0 ? "Drawer matches recorded cash." : diff > 0 ? `Drawer is over by ₦${diff.toFixed(2)}.` : `Drawer is short by ₦${Math.abs(diff).toFixed(2)}.`}
                </p>
              ) : <p className="mt-3 text-sm text-muted-foreground">Enter the counted cash to see the difference.</p>}
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-lg font-semibold">By payment method</h2>
                <div className="mt-3 space-y-2">
                  {Object.entries(summary.byMethod).length === 0 ? <p className="text-sm text-muted-foreground">No payments in this range.</p> : Object.entries(summary.byMethod).map(([m, v]) => (
                    <div key={m} className="flex items-center justify-between text-sm"><span className="text-muted-foreground capitalize">{m.replace(/_/g, " ")}</span><span className="font-medium text-foreground">₦{v.toFixed(2)}</span></div>
                  ))}
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="text-lg font-semibold">By cashier</h2>
                <div className="mt-3 space-y-2">
                  {Object.entries(summary.byCashier).length === 0 ? <p className="text-sm text-muted-foreground">No cashier payments in this range.</p> : Object.entries(summary.byCashier).map(([n, v]) => (
                    <div key={n} className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{n}</span><span className="font-medium text-foreground">₦{v.toFixed(2)}</span></div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
