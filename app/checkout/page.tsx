"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Button, Select } from "@/components/ui";
import { useRouter, useSearchParams } from "next/navigation";

import { Suspense } from "react";
function CheckoutInner() {
 const searchParams = useSearchParams();
 const router = useRouter();
 const orderNum = searchParams.get("order");
 const [order, setOrder] = useState<any>(null);
 const [method, setMethod] = useState("cash");
 const [paying, setPaying] = useState(false);
 const [msg, setMsg] = useState<string | null>(null);

 useEffect(() => {
 if (!orderNum) return;
 const supabase = createClient();
 (async () => {
 const { data } = await supabase.from("orders").select("id,order_number,total,payment_status,status").eq("order_number", orderNum).single();
 setOrder(data);
 })();
 }, [orderNum]);

 async function pay() {
 if (!order) return;
 setPaying(true);
 setMsg(null);
 const supabase = createClient();
 const { data: { user } } = await supabase.auth.getUser();
 const { error: payErr } = await supabase.from("payments").insert({
 order_id: order.id,
 method,
 amount: Number(order.total),
 cashier_id: user?.id ?? null,
 status: "completed",
 });
 if (payErr) { setMsg(payErr.message); setPaying(false); return; }
 const { error: updErr } = await supabase.from("orders").update({ payment_status: "paid" }).eq("id", order.id);
 if (updErr) { setMsg(updErr.message); setPaying(false); return; }
 setPaying(false);
 router.push(`/orders?order=${order.order_number}`);
 }

 if (!order) return <main className="min-h-screen bg-background px-6 py-12 text-foreground"><div className="mx-auto max-w-md"><p className="text-sm text-muted-foreground">Loading…</p></div></main>;

 return (
 <main className="min-h-screen bg-background px-6 py-12 text-foreground">
 <div className="mx-auto max-w-md">
 <Card className="p-6">
 <h1 className="text-[28px] font-normal">Checkout</h1>
 <p className="mt-2 text-sm text-muted-foreground">Order {order.order_number}</p>
 <p className="mt-4 text-sm">Total: <span className="font-medium">₦{Number(order.total).toFixed(2)}</span></p>
 <p className="mt-2 text-sm text-muted-foreground">Status: {order.payment_status}</p>
 {order.payment_status === "paid" ? (
 <p className="mt-4 text-sm text-green-600">Already paid.</p>
 ) : (
 <>
 <div className="mt-4">
 <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)}>
 <option value="cash">Cash</option>
 <option value="card">Card</option>
 <option value="mobile">Mobile</option>
 </Select>
 </div>
 <Button className="mt-4 w-full" disabled={paying} onClick={pay}>{paying ? "Processing..." : "Pay now"}</Button>
 </>
 )}
 {msg ? <p className="mt-3 text-sm text-red-600">{msg}</p> : null}
 </Card>
 </div>
 </main>
 );

}
export default function CheckoutPage() {
 return (
 <Suspense fallback={<main className="min-h-screen bg-background px-6 py-12 text-foreground"><div className="mx-auto max-w-md"><p className="text-sm text-muted-foreground">Loading…</p></div></main>}>
 <CheckoutInner />
 </Suspense>
 );
}
