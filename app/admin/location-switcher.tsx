"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Loc = { id: string; name: string; active: boolean | null };

export function LocationSwitcher({ role }: { role: string }) {
  const [locs, setLocs] = useState<Loc[]>([]);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const canSwitch = role === "owner" || role === "manager";

  useEffect(() => {
    if (!canSwitch) return;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("locations").select("id,name,active").order("name");
      setLocs((data ?? []) as Loc[]);
      const cookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
      setValue(decodeURIComponent(cookie));
    })();
  }, [canSwitch]);

  if (!canSwitch) return null;

  const current = value ? locs.find((l) => l.id === value) : null;
  const label = current ? current.name : "All locations";

  function onChange(next: string) {
    setValue(next);
    document.cookie = `dh_location=${encodeURIComponent(next)}; path=/; max-age=31536000`;
    try { localStorage.setItem("dh_location", next); } catch {}
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground hover:bg-muted"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Switch location context"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.5" />
        </svg>
        <span className="max-w-[160px] truncate">{label}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open ? (
        <div role="menu" className="absolute left-0 mt-2 w-64 rounded-xl border border-border bg-card p-1 shadow-lg z-50">
          <button
            type="button"
            role="menuitem"
            onClick={() => onChange("")}
            className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${value === "" ? "bg-muted text-foreground font-medium" : "text-foreground"}`}
          >
            All locations
            <span className="block text-xs text-muted-foreground">Aggregate across every location</span>
          </button>
          {locs.map((l) => (
            <button
              key={l.id}
              type="button"
              role="menuitem"
              onClick={() => onChange(l.id)}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${value === l.id ? "bg-muted text-foreground font-medium" : "text-foreground"}`}
            >
              {l.name}
              {l.active === false ? <span className="ml-2 text-xs text-muted-foreground">(inactive)</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
