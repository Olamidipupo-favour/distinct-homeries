import { NextRequest, NextResponse } from "next/server";
import { sendPush } from "@/lib/push";

export async function POST(request: Request) {
 const body = await request.json();
 if (!Array.isArray(body.userIds) || !body.payload) {
 return NextResponse.json({ error: "userIds and payload required" }, { status: 400 });
 }
 await sendPush(body.userIds, body.payload);
 return NextResponse.json({ ok: true });
}
