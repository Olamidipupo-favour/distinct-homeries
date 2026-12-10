import type { InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string };

export function Radio({ label, className = "", ...props }: Props) {
  return (
    <label className="inline-flex items-center gap-3 text-sm text-foreground">
      <input
        type="radio"
        className={`h-4 w-4 border border-border bg-card accent-brand focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${className}`}
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
