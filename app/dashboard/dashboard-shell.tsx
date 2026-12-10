"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";
import { NavIcon } from "@/app/admin/nav-icons";

type Item = { href: string; label: string; icon: string };

const ITEMS: Record<string, Item[]> = {
 owner: [
  { href: "/admin", label: "Admin", icon: "grid" },
  { href: "/pos", label: "POS", icon: "grid" },
  { href: "/pos/manual-sale", label: "Manual sale", icon: "scale" },
  { href: "/inventory", label: "Inventory", icon: "list" },
  { href: "/kitchen", label: "Kitchen", icon: "bars" },
 ],
 manager: [
  { href: "/admin", label: "Admin", icon: "grid" },
  { href: "/pos", label: "POS", icon: "grid" },
  { href: "/pos/manual-sale", label: "Manual sale", icon: "scale" },
  { href: "/inventory", label: "Inventory", icon: "list" },
  { href: "/kitchen", label: "Kitchen", icon: "bars" },
 ],
 cashier: [
  { href: "/pos", label: "POS", icon: "grid" },
  { href: "/pos/manual-sale", label: "Manual sale", icon: "scale" },
  { href: "/inventory", label: "Inventory", icon: "list" },
 ],
 kitchen: [
  { href: "/kitchen", label: "Kitchen board", icon: "bars" },
 ],
 customer: [
  { href: "/orders", label: "My orders", icon: "clipboard" },
 ],
};

function isActive(pathname: string, href: string, items: { href: string }[]) {
 if (pathname === "/profile") return false;
 const matches = items.map((i) => i.href).filter((h) => pathname === h || pathname.startsWith(h + "/"));
 const best = matches.sort((a, b) => b.length - a.length)[0];
 return best === href;
}


export function DashboardShell({ role, children }: { role?: string; children: React.ReactNode }) {
 const pathname = usePathname();
 const [resolvedRole, setResolvedRole] = useState(role ?? "");
 const items = ITEMS[resolvedRole] ?? [];
 const [collapsed, setCollapsed] = useState(() => (typeof window !== "undefined" && window.localStorage.getItem("dashboard_sidebar_collapsed") === "1"));
 const [user, setUser] = useState<{ email?: string; user_metadata?: Record<string, unknown> } | null>(null);
 const [open, setOpen] = useState(false);
 const ref = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (!open) return;
  const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
  document.addEventListener("mousedown", onDoc);
  return () => document.removeEventListener("mousedown", onDoc);
 }, [open]);
 useEffect(() => {
  (async () => {
   const supabase = createClient();
   const { data } = await supabase.auth.getUser();
   if (data?.user) {
    setUser(data.user as { email?: string; user_metadata?: Record<string, unknown> });
    if (!role) {
     const { data: prof } = await supabase.from("user_profiles").select("role").eq("id", data.user.id).maybeSingle();
     if (prof?.role) setResolvedRole(prof.role);
    }
   }
  })();
 }, [role]);

 function toggle() {
  setCollapsed((c) => {
   const next = !c;
   window.localStorage.setItem("dashboard_sidebar_collapsed", next ? "1" : "0");
   return next;
  });
 }

 return (
  <div className="flex h-[100dvh] overflow-hidden bg-background text-foreground">
   <aside className={`hidden shrink-0 flex-col border-r border-border bg-card md:flex ${collapsed ? "w-[72px]" : "w-56"}`}>
    <div className="flex items-center justify-between gap-2 border-b border-border p-4">
     {collapsed ? <span className="mx-auto text-sm font-semibold text-brand">DH</span> : <Logo />}
    </div>
    <nav aria-label="Dashboard" className="flex-1 overflow-y-auto p-2">
     {items.map((i) => {
      const active = isActive(pathname, i.href, items);
      return (
       <Link
        key={i.href}
        href={i.href}
        title={i.label}
        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${active ? "bg-brand text-background" : "text-foreground hover:bg-muted"} ${collapsed ? "justify-center" : ""}`}
       >
        <span aria-hidden="true" className="flex shrink-0"><NavIcon name={i.icon as any} /></span>
        {collapsed ? <span className="sr-only">{i.label}</span> : i.label}
       </Link>
      );
     })}
    </nav>
    <div className="border-t border-border p-2">
     <button
      type="button"
      onClick={toggle}
      className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
     >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
       {collapsed
        ? <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="13 6 19 12 13 18" /></>
        : <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="11 6 5 12 11 18" /></>}
      </svg>
      {collapsed ? null : <span>Collapse</span>}
     </button>
    </div>
   </aside>
   <div className="flex min-w-0 flex-1 flex-col">
    <div className="flex items-center justify-between gap-3 border-b border-border bg-card p-3">
     <div className="md:hidden"><Logo /></div>
     <div className="ml-auto flex items-center gap-2" ref={ref}>
      {user ? (
       <div className="relative">
        <button
         type="button"
         onClick={() => setOpen((o) => !o)}
         className="flex items-center gap-2 rounded-full border border-border bg-card px-2 py-1.5 pr-3 text-sm text-foreground hover:bg-muted"
         aria-haspopup="menu"
         aria-expanded={open}
        >
         {user.user_metadata?.avatar_url || user.user_metadata?.picture ? (
          <img src={(user.user_metadata?.avatar_url || user.user_metadata?.picture) as string} alt={(user.user_metadata?.full_name || user.email || "avatar") as string} className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
         ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold text-background">{(user.user_metadata?.full_name as string || user.email || "D").slice(0,1).toUpperCase()}</span>
         )}
         <span className="max-w-[140px] truncate">{(user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "User"}</span>
        </button>
        {open ? (
         <div role="menu" className="absolute right-0 mt-2 w-44 rounded-xl border border-border bg-card p-1 shadow-lg z-50">
          <a href="/profile" role="menuitem" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted">Profile</a>
          <button type="button" role="menuitem" onClick={async () => { const s = createClient(); await s.auth.signOut(); window.location.href = "/"; }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-muted">Log out</button>
         </div>
        ) : null}
       </div>
      ) : null}
     </div>
    </div>
    <div className="border-b border-border bg-card p-3 md:hidden">
     <nav className="flex gap-2 overflow-x-auto">
      {items.map((i) => (
       <Link key={i.href} href={i.href} className="whitespace-nowrap rounded-xl border border-border px-3 py-1 text-sm text-muted-foreground">{i.label}</Link>
      ))}
     </nav>
    </div>
    <div className="flex-1 overflow-y-auto">{children}</div>
   </div>
  </div>
 );
}
