import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SettingsClient } from "./settings-client";

export const instant = false;

export default async function AdminSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/settings");
  const role = await getRole(user);
  if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

  const { data: settings } = await supabase.from("app_settings").select("key,value");
  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-3xl">
        <h1 className="mt-3 text-[32px] font-normal">Settings</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage restaurant settings. Changes apply across the system.</p>
        <SettingsClient settings={settings ?? []} />
      </div>
    </main>
  );
}
