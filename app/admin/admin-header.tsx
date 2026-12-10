"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

type User = { email?: string; user_metadata?: Record<string, unknown> };

export function AdminHeader() {
 const [user, setUser] = useState<User | null>(null);
 const [open, setOpen] = useState(false);
 const ref = useRef<HTMLDivElement>(null);

 useEffect(() => {
  (async () => {
   const supabase = createClient();
   const { data } = await supabase.auth.getUser();
   if (data?.user) setUser(data.user as unknown as User);
  })();
 }, []);

 useEffect(() => {
  if (!open) return;
  const onDoc = (e: MouseEvent) => {
   if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
  };
  document.addEventListener("mousedown", onDoc);
  return () => document.removeEventListener("mousedown", onDoc);
 }, [open]);

 async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  window.location.href = "/";
 }

 const name = (user?.user_metadata?.full_name as string) || user?.email?.split("@")[0] || "Admin";
 const avatar = (user?.user_metadata?.avatar_url as string) || (user?.user_metadata?.picture as string) || null;

 return (
  <div className="relative" ref={ref}>
   <button
    type="button"
    onClick={() => setOpen((o) => !o)}
    className="flex items-center gap-2 rounded-full border border-border bg-card px-2 py-1.5 pr-3 text-sm text-foreground hover:bg-muted"
    aria-haspopup="menu"
    aria-expanded={open}
   >
    {avatar ? (
     <img src={avatar} alt="" className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
    ) : (
     <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-background">{name.slice(0, 1).toUpperCase()}</span>
    )}
    <span className="max-w-[140px] truncate">{name}</span>
   </button>
   {open ? (
    <div
     role="menu"
     className="absolute right-0 mt-2 w-48 rounded-[8px] border border-border bg-card p-1 shadow-lg"
    >
     <Link href="/admin/settings" role="menuitem" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">Settings</Link>
     <Link href="/admin/users" role="menuitem" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">User management</Link>
     <Link href="/admin/staff-time" role="menuitem" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">Staff time</Link>
     <button type="button" role="menuitem" onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-muted">Log out</button>
    </div>
   ) : null}
  </div>
 );
}
