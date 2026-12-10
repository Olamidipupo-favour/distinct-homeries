export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminShell } from "./admin-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/admin");
 const role = await getRole(user);
 if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

 return <AdminShell role={role}>{children}</AdminShell>;
}
