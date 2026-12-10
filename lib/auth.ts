import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type Role = "owner" | "manager" | "cashier" | "kitchen" | "customer";

export async function getRole(user: User | null): Promise<Role | null> {
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  return (data?.role as Role) ?? null;
}

export function dashboardForRole(role: Role | null): string {
  switch (role) {
    case "owner":
    case "manager":
    case "cashier":
      return "/dashboard";
    case "kitchen":
      return "/kitchen";
    case "customer":
      return "/orders";
    default:
      return "/";
  }
}
