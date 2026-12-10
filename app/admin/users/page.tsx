export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminUsers } from "../users";

export default async function AdminUsersPage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/admin/users");
 const role = await getRole(user);
 if (!role || !["owner", "manager"].includes(role)) redirect("/dashboard");

 const { data: profiles } = await supabase
  .from("user_profiles")
  .select("id, full_name, role, created_at")
  .order("created_at", { ascending: false });

 // The current user is filtered from the user management list.
 const visible = (profiles ?? []).filter((p) => p.id !== user.id);

 return (
  <main className="min-h-screen bg-background px-6 py-10 text-foreground">
   <div className="mx-auto max-w-5xl">
    <h1 className="mt-3 text-[32px] font-normal">User management</h1>
    <p className="mt-2 text-sm text-muted-foreground">Manage staff roles and access.</p>
    <div className="mt-8">
     <AdminUsers profiles={visible} currentUserId={user.id} currentRole={role} />
    </div>
   </div>
  </main>
 );
}
