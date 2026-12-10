"use client";

import { useEffect } from "react";

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
 useEffect(() => {
  if (!open) return;
  const onKey = (e: KeyboardEvent) => {
   if (e.key === "Escape") onClose();
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
 }, [open, onClose]);

 if (!open) return null;
 return (
  <div
   className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
   role="presentation"
   onClick={onClose}
  >
   <div
    role="dialog"
    aria-modal="true"
    aria-label={title}
    className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[8px] border border-border bg-card p-6"
    onClick={(e) => e.stopPropagation()}
   >
    <h2 className="text-[20px] font-normal">{title}</h2>
    <div className="mt-4">{children}</div>
   </div>
  </div>
 );
}
