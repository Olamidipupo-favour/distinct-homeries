import { NextResponse } from "next/server";

export async function POST(request: Request) {
 const secret = process.env.FLUTTERWAVE_SECRET_KEY;
 if (!secret) return NextResponse.json({ error: "Missing FLUTTERWAVE_SECRET_KEY" }, { status: 500 });
 try {
 const body = await request.json();
 const txRef = body?.tx_ref;
 if (!txRef) return NextResponse.json({ error: "tx_ref required" }, { status: 400 });
 const res = await fetch(`https://api.flutterwave.com/v3/transactions/${txRef}`, {
 method: "GET",
 headers: { Authorization: `Bearer ${secret}` },
 });
 const data = await res.json();
 return NextResponse.json({ status: data?.data?.status ?? null, tx_ref: txRef, link: data?.data?.link ?? null });
 } catch (e: any) {
 return NextResponse.json({ error: String(e) }, { status: 500 });
 }
}
