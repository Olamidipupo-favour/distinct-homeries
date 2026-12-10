"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, Input, Button } from "@/components/ui";
import { toast } from "@/lib/toast";

type SettingDef = {
  key: string;
  label: string;
  description: string;
  placeholder?: string;
  type?: string;
  group: "Operations" | "Receipts & support";
};

const KNOWN: SettingDef[] = [
  { key: "pickup_override_code", label: "Pickup override code", description: "Manager code used when a customer's name does not match at pickup.", placeholder: "e.g. 1234", group: "Operations" },
  { key: "tax_rate_percent", label: "Tax rate (%)", description: "Percentage tax applied to orders. Use 0 if none.", placeholder: "0", type: "number", group: "Operations" },
  { key: "support_phone", label: "Support phone", description: "Phone number shown to customers for help.", placeholder: "+234...", group: "Receipts & support" },
  { key: "receipt_footer", label: "Receipt footer", description: "Short message printed at the bottom of receipts.", placeholder: "Thank you for ordering!", group: "Receipts & support" },
];

const GROUPS: SettingDef["group"][] = ["Operations", "Receipts & support"];

export function SettingsClient({ settings }: { settings: { key: string; value: string }[] }) {
  const initial: Record<string, string> = {};
  for (const d of KNOWN) initial[d.key] = "";
  for (const s of settings) initial[s.key] = s.value ?? "";
  const [vals, setVals] = useState<Record<string, string>>(initial);
  const [saving, setSaving] = useState<string | null>(null);

  async function save(key: string) {
    setSaving(key);
    const supabase = createClient();
    const { error } = await supabase.from("app_settings").upsert({ key, value: vals[key] ?? "" });
    setSaving(null);
    if (error) { toast(error.message); return; }
    toast("Setting saved.");
  }

  const custom = settings.filter((s) => !KNOWN.some((k) => k.key === s.key));

  return (
    <div className="mt-8 space-y-8">
      {GROUPS.map((group) => (
        <section key={group}>
          <h2 className="text-sm font-medium text-foreground">{group}</h2>
          <div className="mt-3 space-y-3">
            {KNOWN.filter((d) => d.group === group).map((d) => {
              const configured = (vals[d.key] ?? "").trim().length > 0;
              return (
                <Card key={d.key} className="p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{d.label}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${configured ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground"}`}>
                          {configured ? "Configured" : "Not set"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{d.description}</p>
                      <div className="mt-4 max-w-md">
                        <Input
                          label={d.label}
                          type={d.type ?? "text"}
                          value={vals[d.key] ?? ""}
                          onChange={(e) => setVals({ ...vals, [d.key]: e.target.value })}
                          placeholder={d.placeholder}
                        />
                      </div>
                    </div>
                    <div className="sm:pt-7">
                      <Button size="sm" onClick={() => save(d.key)} disabled={saving === d.key}>
                        {saving === d.key ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ))}

      {custom.length > 0 ? (
        <section>
          <h2 className="text-sm font-medium text-foreground">Other settings</h2>
          <div className="mt-3 space-y-3">
            {custom.map((s) => (
              <Card key={s.key} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex-1 max-w-md">
                    <Input label={s.key} value={vals[s.key] ?? ""} onChange={(e) => setVals({ ...vals, [s.key]: e.target.value })} />
                  </div>
                  <Button size="sm" onClick={() => save(s.key)} disabled={saving === s.key}>
                    {saving === s.key ? "Saving..." : "Save"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
