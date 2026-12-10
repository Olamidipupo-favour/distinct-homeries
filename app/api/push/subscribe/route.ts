import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
 const body = await request.json();
 const supabase = await createClient();
 const { data: { user } } = await supabase.auth.getUser();
 if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
 const { error } = await supabase.from("push_subscriptions").insert({
 user_id: user.id,
 endpoint: body.endpoint,
 keys: body.keys,
 });
 if (error) return NextResponse.json({ error: error.message }, { status: 400 });
 return NextResponse.json({ ok: true });
}
