"use client";

import { useEffect, useState } from "react";
import { startOfflineSync } from "@/lib/offline-sync";

export function OfflineIndicator() {
 const [offline, setOffline] = useState(false);

 useEffect(() => {
 startOfflineSync();
 const update = () => setOffline(!navigator.onLine);
 update();
 window.addEventListener("online", update);
 window.addEventListener("offline", update);
 return () => {
 window.removeEventListener("online", update);
 window.removeEventListener("offline", update);
 };
 }, []);

 if (offline) {
 return <div className="fixed bottom-0 left-0 right-0 z-[60] bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">You&apos;re offline</div>;
 }
 return null;
}
