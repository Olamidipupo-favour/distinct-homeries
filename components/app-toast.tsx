"use client";

import { useEffect, useState } from "react";

type ToastItem = { id: number; message: string };

export function AppToast() {
 const [toasts, setToasts] = useState<ToastItem[]>([]);

 useEffect(() => {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent).detail;
    const t: ToastItem = { id: Date.now(), message: detail.message };
    setToasts((ts) => [...ts, t]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 5000);
  };
  window.addEventListener("app-toast", handler);
  return () => window.removeEventListener("app-toast", handler);
 }, []);

 if (toasts.length === 0) return null;
 return (
 <div className="fixed bottom-4 left-1/2 z-[80] -translate-x-1/2 space-y-2" role="status" aria-live="polite">
 {toasts.map((t) => (
 <div key={t.id} className="rounded-xl bg-brand px-4 py-2 text-sm text-white shadow">{t.message}</div>
 ))}
 </div>
 );
}
