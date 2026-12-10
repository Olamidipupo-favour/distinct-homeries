export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Card, Button } from "@/components/ui";
import { printThermalReceipt, type ThermalReceiptInput } from "@/lib/thermal-receipt";
import { AutoPrint } from "./auto-print";

type Order = { id: string; order_number: string; created_at: string; table_id: string | null; total: number; tax: number; discount: number; status: string; location_id: string | null };
type ItemRow = { quantity: number; menu_items: { name: string; price: number } | null };
type PayRow = { method: string; cashier_id: string | null };

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ orderId: string }>; searchParams: Promise<{ autoprint?: string }> }) {
 const { orderId } = await params;
 const sp = await searchParams;
 const autoprint = sp?.autoprint === "1";
 const supabase = await createClient();
 const { data: order } = await supabase
 .from("orders")
 .select("id,order_number,created_at,table_id,total,tax,discount,status,location_id")
 .eq("id", orderId)
 .maybeSingle();
 if (!order) notFound();
 const { data: loc } = await supabase
 .from("locations")
 .select("name,address,phone,receipt_mode")
 .eq("id", order.location_id)
 .maybeSingle();
 const { data: rawItems } = await supabase
 .from("order_items")
 .select("quantity,menu_items(name,price)")
 .eq("order_id", order.id);
 const items = (rawItems ?? []) as unknown as ItemRow[];
 const { data: rawPay } = await supabase
 .from("payments")
 .select("method,cashier_id")
 .eq("order_id", order.id)
 .limit(1);
 const pay = (rawPay ?? [])[0] ?? null;
 const cashierName = pay?.cashier_id
 ? (await supabase.from("user_profiles").select("full_name").eq("id", pay.cashier_id).maybeSingle())?.data?.full_name ?? null
 : null;

 const subtotal = items.reduce((s, r) => s + (r.menu_items ? Number(r.menu_items.price) * r.quantity : 0), 0);
 const lines = items.map((r) => `${r.quantity} x ${r.menu_items?.name ?? "?"} - ₦${(r.menu_items ? Number(r.menu_items.price) * r.quantity : 0).toFixed(2)}`);
 const totals = { subtotal, tax: Number(order.tax), discount: Number(order.discount), total: Number(order.total) };
 const thermalInput: ThermalReceiptInput = {
 location: loc ? { name: loc.name, address: loc.address, phone: loc.phone } : null,
 order_number: order.order_number,
 date: new Date(order.created_at).toLocaleString(),
 items: items.map((r) => ({ quantity: r.quantity, name: r.menu_items?.name ?? "?", amount: r.menu_items ? Number(r.menu_items.price) * r.quantity : 0 })),
 totals,
 footer: "Thank you!"
 };
 const showThermal = !!(loc?.receipt_mode && (loc.receipt_mode.includes("print") || loc.receipt_mode.includes("both")));
 return (
 <main className="min-h-screen bg-background px-6 py-12 text-foreground">
 <div className="mx-auto max-w-md">
  <Card className="p-5 receipt-print-area">
   <p className="text-sm text-muted-foreground">{loc?.name ?? "Restaurant"}</p>
   {loc?.address ? <p className="mt-1 text-sm">{loc.address}</p> : null}
   <h1 className="mt-3 text-[24px] font-normal">Order #{order.order_number}</h1>
   <p className="mt-1 text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
   <p className="mt-2 text-sm">Table: {order.table_id ?? "—"}</p>
   <ul className="mt-4 space-y-1">
    {lines.map((l, i) => <li key={i} className="text-sm">{l}</li>)}
   </ul>
   <div className="mt-4 space-y-1 text-sm">
    <p>Subtotal: ₦{subtotal.toFixed(2)}</p>
    <p>Tax: ₦{totals.tax.toFixed(2)}</p>
    <p>Discount: ₦{totals.discount.toFixed(2)}</p>
    <p>Total: ₦{totals.total.toFixed(2)}</p>
   </div>
   <p className="mt-2 text-sm">Payment method: {pay?.method ?? "unpaid"}</p>
   <p className="mt-1 text-sm">Cashier: {cashierName ?? "—"}</p>
   <div className="mt-6 flex gap-2">
    <Button onClick={() => window.print()}>Print</Button>
    <Button variant="secondary" onClick={async () => {
      const res = await fetch("/api/receipt/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id }) });
      if (!res.ok) alert("Email receipt not available (Resend not configured).");
    }}>Email receipt</Button>
    {showThermal ? (
     <Button variant="secondary" onClick={async () => {
       const ok = await printThermalReceipt(thermalInput);
       if (ok) alert("Thermal receipt sent to printer.");
     }}>Print thermal (ESC/POS)</Button>
    ) : null}
   </div>
  </Card>
  {autoprint ? <AutoPrint /> : null}
 </div>
 </main>
 );
}
