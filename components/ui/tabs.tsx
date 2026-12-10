"use client";

import { useState } from "react";

type Tab = { id: string; label: string };

type Props = {
  tabs: Tab[];
  defaultTab?: string;
};

export function Tabs({ tabs, defaultTab }: Props) {
  const [active, setActive] = useState(defaultTab ?? tabs[0]?.id);
  return (
    <div>
      <div className="flex gap-6 border-b border-border">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActive(tab.id)}
              className={`-mb-px border-b-2 pb-3 text-sm transition-colors duration-150 ${
                isActive
                  ? "border-brand text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="pt-4 text-sm text-muted-foreground">
        {tabs.find((t) => t.id === active)?.label} content
      </div>
    </div>
  );
}
