import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const number = (searchParams.get("number") || "").trim();
  if (!number || number.length > 40) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const admin = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: o } = await admin
    .from("orders")
    .select("id,order_number,status,total,customer_name,phone,created_at,payment_status,location_id")
    .eq("order_number", number)
    .maybeSingle();
  if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: items } = await admin
    .from("order_items")
    .select("id,menu_item_id,quantity,unit_price,menu_items(name,image_url)")
    .eq("order_id", o.id);

  return NextResponse.json({ order: o, items: items ?? [] });
}
