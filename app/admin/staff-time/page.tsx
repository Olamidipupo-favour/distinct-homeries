import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { StaffTimeClient } from "./staff-time-client";

export const instant = false;

export default async function StaffTimePage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/admin/staff-time");
 const role = await getRole(user);
 if (!role || (role !== "owner" && role !== "manager")) redirect("/dashboard");
 return (
  <main className="min-h-screen bg-background px-6 py-10 text-foreground">
   <div className="mx-auto max-w-5xl">
    <h1 className="mt-3 text-[32px] font-normal">Staff time</h1>
    <p className="mt-2 text-sm text-muted-foreground">Record staff clock-in/out entries for manager approval.</p>
    <StaffTimeClient />
   </div>
  </main>
 );
}
