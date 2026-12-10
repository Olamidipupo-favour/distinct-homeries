"use client";

import { useEffect } from "react";

// Triggered via /receipt/[orderId]?autoprint=1 (pickup auto-print flow).
export function AutoPrint() {
 useEffect(() => {
 window.print();
 }, []);
 return null;
}
