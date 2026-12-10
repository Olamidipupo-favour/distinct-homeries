import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AuditClient } from "./audit-client";

export const instant = false;

export default async function AuditPage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/admin/audit");
 const role = await getRole(user);
 if (!role || (role !== "owner" && role !== "manager")) redirect("/dashboard");
 return (
  <main className="min-h-screen bg-background px-6 py-10 text-foreground">
   <div className="mx-auto max-w-4xl">
    <h1 className="mt-3 text-[32px] font-normal">Audit log</h1>
    <p className="mt-2 text-sm text-muted-foreground">Review and approve manual entries (cash sales, inventory adjustments, staff time).</p>
    <AuditClient />
   </div>
  </main>
 );
}
