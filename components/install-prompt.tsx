"use client";

import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const KEY = "dh-install-dismissed";

export function InstallPrompt() {
 const [deferred, setDeferred] = useState<BIPEvent | null>(null);
 const [show, setShow] = useState(false);

 useEffect(() => {
 try {
 const t = localStorage.getItem(KEY);
 if (t && Date.now() - parseInt(t, 10) < 7 * 24 * 60 * 60 * 1000) return;
 } catch {}
 const handler = (e: Event) => {
 e.preventDefault();
 setDeferred(e as BIPEvent);
 setShow(true);
 };
 window.addEventListener("beforeinstallprompt", handler);
 return () => window.removeEventListener("beforeinstallprompt", handler);
 }, []);

 if (!show || !deferred) return null;

 async function install() {
 if (!deferred) return;
 await deferred.prompt();
 await deferred.userChoice;
 setShow(false);
 setDeferred(null);
 }

 function dismiss() {
 try { localStorage.setItem(KEY, String(Date.now())); } catch {}
 setShow(false);
 setDeferred(null);
 }

 return (
 <div className="fixed bottom-0 left-0 right-0 z-50 bg-card p-4 shadow-xl">
 <div className="mx-auto flex max-w-md items-center justify-between gap-3">
 <p className="text-sm text-muted-foreground">Add to Home Screen</p>
 <div className="flex gap-2">
 <button type="button" onClick={install} className="rounded bg-brand px-3 py-1 text-sm text-white">Install</button>
 <button type="button" onClick={dismiss} className="text-sm text-foreground underline underline-offset-4">Dismiss</button>
 </div>
 </div>
 </div>
 );
}
