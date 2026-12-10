"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { AdminHeader } from "./admin-header";
import { LocationSwitcher } from "./location-switcher";
import { NAV_ITEMS } from "./nav-items";
import { NavIcon } from "./nav-icons";

function isActive(pathname: string, href: string) {
 if (href === "/admin") return pathname === "/admin";
 return pathname === href || pathname.startsWith(href + "/");
}

export function AdminShell({ role, children }: { role: string; children: React.ReactNode }) {
 const pathname = usePathname();
 const [collapsed, setCollapsed] = useState(false);
 const items = NAV_ITEMS.filter((i) => i.roles.includes(role));

 useEffect(() => {
  const v = window.localStorage.getItem("admin_sidebar_collapsed");
  if (v === "1") setCollapsed(true);
 }, []);

 function toggle() {
  setCollapsed((c) => {
   const next = !c;
   window.localStorage.setItem("admin_sidebar_collapsed", next ? "1" : "0");
   return next;
  });
 }

 return (
  <div className="flex h-[100dvh] overflow-hidden bg-background text-foreground">
   {/* Desktop sidebar: own scroll, never cut off */}
   <aside className={`hidden shrink-0 flex-col border-r border-border bg-card md:flex ${collapsed ? "w-[72px]" : "w-60"}`}>
    <div className="flex items-center justify-between gap-2 border-b border-border p-4">
     {collapsed ? (
      <span className="mx-auto text-sm font-semibold text-brand">DH</span>
     ) : (
      <Logo />
     )}
    </div>
    <nav aria-label="Admin" className="flex-1 overflow-y-auto p-2">
     {items.map((i) => {
      const active = isActive(pathname, i.href);
      return (
       <Link
        key={i.href}
        href={i.href}
        title={i.label}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${active ? "bg-brand text-background" : "text-foreground hover:bg-muted"} ${collapsed ? "justify-center" : ""}`}
       >
        <span aria-hidden="true" className="flex shrink-0">
          <NavIcon name={i.icon} />
        </span>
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
      title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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
    {/* Mobile top nav */}
    <div className="border-b border-border bg-card p-3 md:hidden">
     <Logo />
     <nav aria-label="Admin" className="mt-2 flex gap-2 overflow-x-auto">
      {items.map((i) => (
       <Link
        key={i.href}
        href={i.href}
        aria-current={isActive(pathname, i.href) ? "page" : undefined}
        className={`whitespace-nowrap rounded-xl border px-3 py-1 text-sm ${isActive(pathname, i.href) ? "border-brand bg-brand/10 text-foreground" : "border-border text-muted-foreground"}`}
       >
        {i.label}
       </Link>
      ))}
     </nav>
    </div>
    {/* Header: user menu (settings, user management, logout) */}
    <div className="flex items-center justify-between gap-3 border-b border-border bg-card p-3">
     <LocationSwitcher role={role} />
     <div className="ml-auto"><AdminHeader /></div>
    </div>
    {/* Content area with independent scroll */}
    <div className="flex-1 overflow-y-auto">{children}</div>
   </div>
  </div>
 );
}
