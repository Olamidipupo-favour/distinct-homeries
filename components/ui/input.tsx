import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label?: string };

export function Input({ label, className = "", id, ...props }: Props) {
  const inputId = id || props.name;
  return (
    <label className="flex flex-col gap-2 text-sm text-foreground">
      {label ? <span className="text-muted-foreground">{label}</span> : null}
      <input
        id={inputId}
        className={`h-10 rounded-xl border border-border bg-card px-3 text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none ${className}`}
        {...props}
      />
    </label>
  );
}
