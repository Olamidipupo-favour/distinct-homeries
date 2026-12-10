"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card } from "@/components/ui";
import { cacheMenuAll } from "@/lib/offline-sync";

type Item = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  prep_time_estimate: number | null;
};

export function QrMenu() {
  const [items, setItems] = useState<Item[]>([]);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    async function load() {
      const { data } = await supabase
        .from("menu_items")
        .select("id,name,description,price,category,prep_time_estimate")
        .eq("available", true)
        .order("created_at", { ascending: true });
      setItems((data ?? []) as Item[]);
      cacheMenuAll().catch(() => {});
    }
    load();
    const channel = supabase
      .channel("menu_items_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items", filter: "available=eq.true" }, (payload) => {
        setUpdated(true);
        load();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="mt-8">
      {updated ? <p className="text-sm text-muted-foreground">Menu updated</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => (
          <Card key={it.id} className="p-5">
            <h3 className="text-lg font-normal">{it.name}</h3>
            {it.description ? <p className="mt-1 text-sm text-muted-foreground">{it.description}</p> : null}
            <p className="mt-2 text-sm text-foreground">₦{Number(it.price).toFixed(2)}</p>
            {it.category ? <p className="mt-1 text-xs text-muted-foreground">{it.category}</p> : null}
            {it.prep_time_estimate ? <p className="text-xs text-muted-foreground">~{it.prep_time_estimate} min</p> : null}
          </Card>
        ))}
        {items.length === 0 ? <p className="text-sm text-muted-foreground">No available items.</p> : null}
      </div>
    </div>
  );
}
