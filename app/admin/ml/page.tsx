import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { MLAdminClient } from "./ml-client";

export const instant = false;

export default async function AdminMLPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/ml");
  const role = await getRole(user);
  if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");
  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-6xl">
        <h1 className="mt-3 text-[32px] font-normal">Wait-time ML</h1>
        <p className="mt-2 text-sm text-muted-foreground">Train and monitor the order wait-time prediction model. Predictions use local samples (IndexedDB) and are logged to the server for accuracy tracking.</p>
        <MLAdminClient />
      </div>
    </main>
  );
}
