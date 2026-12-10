"use client";

import { useState } from "react";

type Props = {
  label: string;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
};

export function Toggle({ label, defaultChecked = false, onChange }: Props) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        const next = !checked;
        setChecked(next);
        onChange?.(next);
      }}
      className="inline-flex items-center gap-3 text-sm text-foreground"
    >
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full border border-border transition-colors duration-150 ${
          checked ? "bg-brand" : "bg-muted"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-foreground transition-transform duration-150 ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
      <span className="text-muted-foreground">{label}</span>
    </button>
  );
}
