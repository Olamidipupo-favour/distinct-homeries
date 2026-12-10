import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json();
  const supabase = await createClient();
  const { data: setting } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "pickup_override_code")
    .single();
  const expected = setting?.value ?? process.env.PICKUP_OVERRIDE_PIN;
  if (!expected || body.pin !== expected) {
    return NextResponse.json({ error: "Invalid PIN" }, { status: 401 });
  }
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.rpc("manager_override_pickup", {
    p_order_id: body.orderId,
    p_user_id: user?.id ?? null,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
