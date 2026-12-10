import type { HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLDivElement>;

export function Card({ className = "", ...props }: Props) {
  return (
    <div
      className={`rounded-2xl border border-border bg-card p-6 ${className}`}
      {...props}
    />
  );
}
