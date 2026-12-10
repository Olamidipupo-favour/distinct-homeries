"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSamples, saveModelFromSamples, loadModel } from "@/lib/ml-waittime-db";
import { Card, Button } from "@/components/ui";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type LogRow = { order_id: string; predicted_minutes: number | null; actual_minutes: number | null; error_minutes: number | null; created_at: string };

const PER_PAGE = 10;

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "good" | "bad" | "warn" }) {
  const color = tone === "good" ? "text-green-700" : tone === "bad" ? "text-red-600" : tone === "warn" ? "text-amber-700" : "text-foreground";
  return (
    <Card className="p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </Card>
  );
}

function Bars({ rows }: { rows: { label: string; actual: number; predicted: number | null }[] }) {
  if (rows.length === 0) return null;
  const max = Math.max(1, ...rows.flatMap((r) => [r.actual, r.predicted ?? 0]));
  const h = 160;
  const w = Math.max(320, rows.length * 56);
  const barW = 16;
  return (
    <div className="overflow-x-auto">
      <svg width={w} height={h + 40} viewBox={`0 0 ${w} ${h + 40}`} role="img" aria-label="Actual vs predicted wait time chart">
        {rows.map((r, i) => {
          const x = 24 + i * 56;
          const ah = (r.actual / max) * (h - 20);
          const ph = ((r.predicted ?? 0) / max) * (h - 20);
          return (
            <g key={r.label + i}>
              <rect x={x} y={h - ah} width={barW} height={ah} rx="4" fill="#1f2937" />
              {r.predicted != null ? <rect x={x + barW + 4} y={h - ph} width={barW} height={ph} rx="4" fill="#d97706" /> : null}
              <text x={x + 10} y={h + 16} textAnchor="middle" fontSize="9" fill="#6b7280">{r.label}</text>
            </g>
          );
        })}
        <line x1="16" y1={h} x2={w - 8} y2={h} stroke="#e5e7eb" />
      </svg>
      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-gray-800" />Actual (min)</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-600" />Predicted (min)</span>
      </div>
    </div>
  );
}

export function MLAdminClient() {
 const [count, setCount] = useState(0);
 const [modelReady, setModelReady] = useState(false);
 const [total, setTotal] = useState(0);
 const [mae, setMae] = useState<number | null>(null);
 const [rows, setRows] = useState<LogRow[]>([]);
 const [training, setTraining] = useState(false);
 const [page, setPage] = useState(1);

 async function refreshLocal() {
  const s = await getSamples();
  setCount(s.length);
  const m = await loadModel();
  setModelReady(!!m);
 }

 useEffect(() => { refreshLocal(); }, []);

 useEffect(() => {
  (async () => {
   const supabase = createClient();
   const { data: logs } = await supabase
    .from("wait_time_logs")
    .select("order_id,predicted_minutes,actual_minutes,error_minutes,created_at")
    .order("created_at", { ascending: false });
   const all = (logs ?? []) as LogRow[];
   const done = all.filter((r) => r.actual_minutes != null);
   const errs = done
    .map((r) => r.error_minutes ?? (r.predicted_minutes != null ? Math.abs(Number(r.predicted_minutes) - Number(r.actual_minutes)) : null))
    .filter((e): e is number => e != null);
   setRows(done);
   setTotal(done.length);
   setMae(errs.length > 0 ? errs.reduce((a, b) => a + b, 0) / errs.length : null);
  })().catch(() => {});
 }, []);

 async function train() {
  setTraining(true);
  const ok = await saveModelFromSamples();
  setTraining(false);
  if (ok) { setModelReady(true); toast("Model trained from local samples."); }
  else toast("Not enough samples to train (need at least 50).");
 }

 const chartRows = useMemo(() => rows.slice(0, 12).reverse().map((r, i) => ({
  label: `#${i + 1}`,
  actual: Number(r.actual_minutes ?? 0),
  predicted: r.predicted_minutes == null ? null : Number(r.predicted_minutes),
 })), [rows]);

 const totalPages = pageCount(rows.length, PER_PAGE);
 const safePage = Math.min(page, totalPages);
 const pageRows = paginate(rows, safePage, PER_PAGE);
 const canTrain = count >= 50;
 const modelUsable = mae === null || mae <= 10;

 return (
  <div className="mt-6 space-y-6">
   <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
    <Stat label="Shared samples" value={String(count)} note={canTrain ? "Enough to train" : "Need 50 to train"} tone={canTrain ? "good" : "warn"} />
    <Stat label="Model status" value={modelReady ? "Trained" : "Not trained"} note={modelReady ? "Stored in this browser (IndexedDB)" : "Train when you have enough samples"} tone={modelReady ? "good" : "warn"} />
    <Stat label="Completed logs" value={String(total)} note="Orders with actual wait time" />
    <Stat label="MAE" value={mae === null ? "—" : `${mae.toFixed(2)} min`} note={modelUsable ? "Usable (≤ 10 min)" : "Unusable (> 10 min)"} tone={mae === null ? undefined : modelUsable ? "good" : "bad"} />
   </div>

   <Card className="p-5">
    <div className="flex flex-wrap items-start justify-between gap-4">
     <div>
      <h2 className="text-lg font-semibold">Train model</h2>
      <p className="mt-1 text-sm text-muted-foreground">Training uses wait-time samples shared across all locations and users (stored in Supabase). The trained model is saved in this browser. Sample count reflects the shared dataset.</p>
     </div>
     <Button onClick={train} disabled={training || !canTrain}>{training ? "Training..." : "Train model"}</Button>
    </div>
    {!canTrain ? <p className="mt-3 text-sm text-amber-700">Collect at least 50 completed samples before training. Current: {count}.</p> : null}
   </Card>

   <Card className="p-5">
    <h2 className="text-lg font-semibold">Actual vs predicted (recent)</h2>
    <p className="mt-1 text-sm text-muted-foreground">Last 12 completed orders. Lower gap means better predictions.</p>
    <div className="mt-4">
     {chartRows.length === 0 ? <EmptyState icon={<NavIcon name="bars" />} title="No wait-time logs yet" description="Completed orders with wait-time logs will appear here." /> : <Bars rows={chartRows} />}
    </div>
   </Card>

   <Card className="p-5">
    <h2 className="text-lg font-semibold">Wait-time logs</h2>
    {rows.length === 0 ? (
     <div className="mt-4"><EmptyState icon={<NavIcon name="clock" />} title="No logs yet" description="When orders are completed, actual and predicted wait times will be logged here." /></div>
    ) : (
     <>
      <div className="mt-4 overflow-x-auto">
       <table className="w-full text-left text-sm">
        <thead className="text-muted-foreground">
         <tr className="border-b border-border">
          <th className="py-2 pr-4 font-normal">Time</th>
          <th className="py-2 pr-4 font-normal">Actual</th>
          <th className="py-2 pr-4 font-normal">Predicted</th>
          <th className="py-2 pr-4 font-normal">Error</th>
         </tr>
        </thead>
        <tbody>
         {pageRows.map((r) => {
          const err = r.error_minutes ?? (r.predicted_minutes != null && r.actual_minutes != null ? Math.abs(Number(r.predicted_minutes) - Number(r.actual_minutes)) : null);
          return (
           <tr key={r.order_id} className="border-b border-border last:border-0">
            <td className="py-2 pr-4 text-muted-foreground">{new Date(r.created_at).toLocaleString()}</td>
            <td className="py-2 pr-4 text-foreground">{Number(r.actual_minutes).toFixed(1)} min</td>
            <td className="py-2 pr-4 text-muted-foreground">{r.predicted_minutes != null ? `${Number(r.predicted_minutes).toFixed(1)} min` : "—"}</td>
            <td className="py-2 pr-4 text-muted-foreground">{err != null ? `${Number(err).toFixed(1)} min` : "—"}</td>
           </tr>
          );
         })}
        </tbody>
       </table>
      </div>
      <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
     </>
    )}
   </Card>
  </div>
 );
}
