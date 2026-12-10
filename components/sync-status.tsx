"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import db from "@/lib/offline-sync-db";

type SyncState = "offline" | "syncing" | "synced";

export function SyncStatus() {
 const [state, setState] = useState<SyncState>("synced");
 const [pending, setPending] = useState(0);
 const pathname = usePathname();

 useEffect(() => {
   const update = async () => {
     if (typeof navigator !== "undefined" && !navigator.onLine) {
       setState("offline");
       return;
     }
     const q = await db.sync_queue.toArray();
     setPending(q.length);
     setState(q.length > 0 ? "syncing" : "synced");
   };
   update();
   window.addEventListener("online", update);
   window.addEventListener("offline", update);
   return () => {
     window.removeEventListener("online", update);
     window.removeEventListener("offline", update);
   };
 }, []);

 // The pill is excluded from the landing page.
 if (pathname === "/") return null;

 if (state === "offline") {
 return (
 <button
  className="fixed bottom-4 right-4 z-[60] rounded-full px-3 py-1 text-xs text-white"
  style={{ background: "#b45309" }}
 >
  offline{pending > 0 ? ` (${pending})` : ""}
 </button>
 );
 }
 return (
 <button
  className="fixed bottom-4 right-4 z-[60] rounded-full px-3 py-1 text-xs text-white"
  style={{ background: state === "syncing" ? "#d97706" : "#16a34a" }}
 >
  {state === "syncing" ? `${pending} pending` : "synced"}
 </button>
 );
}
