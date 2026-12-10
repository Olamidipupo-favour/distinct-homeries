import { createClient } from "@/lib/supabase/client";

export interface PushPayload {
 title: string;
 body: string;
}

async function sendToUserIds(userIds: string[], payload: PushPayload) {
 if (!userIds || userIds.length === 0) return;
 await fetch("/api/push", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ userIds, payload }),
 }).catch(() => {});
}

async function userIdsByRole(role: string): Promise<string[]> {
 const supabase = createClient();
 const { data } = await supabase.from("user_profiles").select("id").eq("role", role);
 return (data ?? []).map((u) => u.id);
}

// Order placed -> customer: "Order #DH-XXX placed. Est. X min"
export async function notifyOrderPlaced(order: { order_number: string; customer_id: string | null; estimatedWaitMin?: number | null }) {
 const body = order.estimatedWaitMin != null ? `Est. ${order.estimatedWaitMin} min` : "Order placed";
 if (order.customer_id) await sendToUserIds([order.customer_id], { title: `Order ${order.order_number} placed`, body });
}

// Order accepted -> customer: "Kitchen is preparing your order"
export async function notifyOrderAccepted(order: { order_number: string; customer_id: string | null }) {
 if (order.customer_id) await sendToUserIds([order.customer_id], { title: `Order ${order.order_number} accepted`, body: "Kitchen is preparing your order" });
}

// New order -> kitchen users: "New order #DH-XXX — N items"
export async function notifyNewOrder(order: { order_number: string }) {
 await sendToUserIds(await userIdsByRole("kitchen"), { title: `New order ${order.order_number}`, body: "New order received" });
}

// Low stock -> managers: "Low stock: Jollof Rice ingredients"
export async function notifyLowStock(ingredient: { name: string | null }) {
 if (!ingredient?.name) return;
 await sendToUserIds(await userIdsByRole("manager"), { title: `Low stock: ${ingredient.name}`, body: "Low stock alert" });
}

// Daily summary -> managers: "Today: N orders, ₦X revenue"
export async function sendDailySummary() {
 const supabase = createClient();
 const { data: orders } = await supabase.from("orders").select("total").gte("created_at", new Date().toISOString().slice(0, 10));
 const count = orders?.length ?? 0;
 const revenue = (orders ?? []).reduce((s, o) => s + Number(o.total ?? 0), 0);
 await sendToUserIds(await userIdsByRole("manager"), {
 title: "Daily summary",
 body: `Today: ${count} orders, ₦${revenue.toFixed(2)} revenue`,
 });
}
