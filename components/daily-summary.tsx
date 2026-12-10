"use client";

import { useEffect } from "react";
import { sendDailySummary } from "@/lib/push-triggers";

const SENT_KEY = "dh-daily-summary-sent";

export function DailySummary() {
 useEffect(() => {
 (async () => {
 try {
 if (localStorage.getItem(SENT_KEY) === new Date().toISOString().slice(0, 10)) return;
 localStorage.setItem(SENT_KEY, new Date().toISOString().slice(0, 10));
 await sendDailySummary();
 } catch {}
 })();
 }, []);
 return null;
}
