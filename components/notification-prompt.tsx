"use client";

import { useState } from "react";
import { subscribeToPush } from "@/lib/push-client";
import { dismissNotificationPrompt } from "@/lib/push-prompt";
import { Button } from "@/components/ui";

export function NotificationPrompt() {
 const [open, setOpen] = useState(true);
 const [busy, setBusy] = useState(false);

 if (!open) return null;

 async function enable() {
 setBusy(true);
 const ok = await subscribeToPush();
 if (ok) setOpen(false);
 setBusy(false);
 }

 return (
 <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40" onClick={() => setOpen(false)}>
 <div className="w-full max-w-sm rounded-xl bg-card p-5 shadow-lg" onClick={(e) => e.stopPropagation()}>
 <h3 className="text-[18px] font-normal">Enable notifications?</h3>
 <p className="mt-2 text-sm text-muted-foreground">Get notified when your order status changes.</p>
 <div className="mt-4 flex gap-2">
 <Button onClick={enable} disabled={busy}>{busy ? "Enabling…" : "Enable"}</Button>
 <Button variant="ghost" onClick={() => { dismissNotificationPrompt(); setOpen(false); }}>Not now</Button>
 </div>
 </div>
 </div>
 );
}
