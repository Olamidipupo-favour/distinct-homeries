import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const secret = process.env.FLUTTERWAVE_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Missing FLUTTERWAVE_SECRET_KEY" }, { status: 500 });
  try {
    const body = await request.json();
    const res = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok || data?.status !== "success") {
      return NextResponse.json({ error: data?.message ?? "Flutterwave error" }, { status: res.status });
    }
    return NextResponse.json({ link: data?.data?.link ?? null });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
