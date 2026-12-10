import type { TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string };

export function Textarea({ label, className = "", id, ...props }: Props) {
  const inputId = id || props.name;
  return (
    <label className="flex flex-col gap-2 text-sm text-foreground">
      {label ? <span className="text-muted-foreground">{label}</span> : null}
      <textarea
        id={inputId}
        className={`min-h-24 rounded-lg border border-border bg-card px-3 py-2 text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none ${className}`}
        {...props}
      />
    </label>
  );
}
