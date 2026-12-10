export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { TablesAdmin } from "./tables-client";

export default async function AdminTablesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/tables");
  const role = await getRole(user);
  if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

  const { data: locations } = await supabase.from("locations").select("id,code,name").order("created_at");

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl">
        <h1 className="mt-1 text-[32px] font-normal">Tables</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage tables, location codes, and QR codes for dine-in ordering.</p>
        <TablesAdmin locations={locations ?? []} />
      </div>
    </main>
  );
}
