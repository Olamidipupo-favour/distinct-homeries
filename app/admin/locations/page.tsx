import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LocationsClient, type Location } from "./locations-client";

export const instant = false;

export default async function AdminLocationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/locations");
  const role = await getRole(user);
  if (role !== "owner" && role !== "manager") redirect("/dashboard");

  const { data: locations } = await supabase
    .from("locations")
    .select("id,name,address,phone,tax_rate,receipt_mode,code,timezone,active,created_at")
    .order("created_at", { ascending: true });

  return (
    <main className="min-h-screen bg-background px-6 py-10 text-foreground">
      <div className="mx-auto max-w-5xl">
        <h1 className="mt-1 text-[32px] font-normal">Locations</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage restaurant locations. Deactivating a location keeps its data.</p>
        <LocationsClient initial={(locations ?? []) as Location[]} />
      </div>
    </main>
  );
}
