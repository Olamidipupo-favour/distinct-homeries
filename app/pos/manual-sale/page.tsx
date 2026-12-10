import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ManualSaleClient } from "./manual-sale-client";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";

export const instant = false;

export default async function ManualSalePage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/pos/manual-sale");
 const role = await getRole(user);
 if (!role || !["owner", "manager", "cashier"].includes(role)) redirect("/dashboard");
 return <DashboardShell role={role}><ManualSaleClient /></DashboardShell>;
}
