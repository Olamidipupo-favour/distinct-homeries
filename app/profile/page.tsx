export const instant = false;

import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/app/dashboard/dashboard-shell";
import { Card } from "@/components/ui";

export default async function ProfilePage() {
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) redirect("/login?next=/profile");
 const role = await getRole(user);
 if (!role) redirect("/login?next=/profile");

 const name = (user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "User";

 return (
  <DashboardShell role={role}>
   <div className="mx-auto max-w-2xl px-6 py-10">
    <h1 className="text-[32px] font-normal">Profile</h1>
    <p className="mt-2 text-sm text-muted-foreground">Your account details.</p>
    <Card className="mt-8 p-6 space-y-4">
     <div>
      <p className="text-sm text-muted-foreground">Name</p>
      <p className="mt-1 text-base text-foreground">{name}</p>
     </div>
     <div>
      <p className="text-sm text-muted-foreground">Email</p>
      <p className="mt-1 text-base text-foreground">{user.email}</p>
     </div>
     <div>
      <p className="text-sm text-muted-foreground">Role</p>
      <p className="mt-1 text-base text-foreground capitalize">{role}</p>
     </div>
    </Card>
   </div>
  </DashboardShell>
 );
}
