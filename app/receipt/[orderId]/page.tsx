export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui";
import { type ThermalReceiptInput } from "@/lib/thermal-receipt";
import { ReceiptActions } from "./actions";
import { AutoPrint } from "./auto-print";

type Order = { id: string; order_number: string; created_at: string; table_id: string | null; total: number; tax: number; discount: number; status: string; location_id: string | null; pickup_code: string | null };
type ItemRow = { quantity: number; menu_items: { name: string; price: number } | null };
type PayRow = { method: string; cashier_id: string | null };

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ orderId: string }>; searchParams: Promise<{ autoprint?: string }> }) {
 await connection();
 const { orderId } = await params;
 const sp = await searchParams;
 const autoprint = sp?.autoprint === "1";
 const supabase = await createClient();
 const { data: order } = await supabase
 .from("orders")
 .select("id,order_number,created_at,table_id,total,tax,discount,status,location_id,pickup_code")
 .eq("id", orderId)
 .maybeSingle();
 if (!order) notFound();
 const { data: loc } = await supabase
 .from("locations")
 .select("name,address,phone,receipt_mode")
 .eq("id", order.location_id)
 .maybeSingle();
 const { data: settingsRows } = await supabase.from("app_settings").select("key,value");
 const settingsMap: Record<string,string> = {};
 for (const s of settingsRows ?? []) settingsMap[s.key] = s.value ?? "";
 const receiptFooter = settingsMap["receipt_footer"] || "Thank you!";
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
 footer: receiptFooter
 };
 const showThermal = !!(loc?.receipt_mode && (loc.receipt_mode.includes("print") || loc.receipt_mode.includes("both")));
 return (
 <main className="min-h-screen bg-background px-6 py-12 text-foreground">
 <div className="mx-auto max-w-md">
  <Card className="p-6 receipt-print-area">
   <div className="border-b border-border pb-3">
    <p className="text-sm font-medium text-foreground">{loc?.name ?? "Restaurant"}</p>
    {loc?.address ? <p className="mt-0.5 text-sm text-muted-foreground">{loc.address}</p> : null}
 {settingsMap["support_phone"] ? <p className="mt-1 text-sm text-muted-foreground">Support: {settingsMap["support_phone"]}</p> : null}
   </div>
   <h1 className="mt-4 text-[24px] font-normal">Order #{order.order_number}</h1>
   <p className="mt-1 text-sm text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
   <p className="mt-1 text-sm">Table: {order.table_id ?? "—"}</p>
 {order.pickup_code ? <p className="mt-1 text-sm font-medium">Pickup code: {order.pickup_code}</p> : null}
   <ul className="mt-4 space-y-1">
    {lines.map((l, i) => <li key={i} className="text-sm">{l}</li>)}
   </ul>
   <div className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
    <p className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₦{subtotal.toFixed(2)}</span></p>
    <p className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>₦{totals.tax.toFixed(2)}</span></p>
    <p className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>₦{totals.discount.toFixed(2)}</span></p>
    <p className="flex justify-between font-medium"><span>Total</span><span>₦{totals.total.toFixed(2)}</span></p>
   </div>
   <p className="mt-2 text-sm">Payment method: {pay?.method ?? "unpaid"}</p>
   <p className="mt-1 text-sm">Cashier: {cashierName ?? "—"}</p>
   <ReceiptActions orderId={order.id} showThermal={showThermal} thermalInput={thermalInput} />
  </Card>
  {autoprint ? <AutoPrint /> : null}
 </div>
 </main>
 );
}
