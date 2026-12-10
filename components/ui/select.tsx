import type { SelectHTMLAttributes } from "react";

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label?: string };

export function Select({ label, className = "", id, children, ...props }: Props) {
  const inputId = id || props.name;
  return (
    <label className="flex flex-col gap-2 text-sm text-foreground">
      {label ? <span className="text-muted-foreground">{label}</span> : null}
      <select
        id={inputId}
        className={`h-10 rounded-xl border border-border bg-card px-3 text-foreground focus:border-brand focus:outline-none ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}
