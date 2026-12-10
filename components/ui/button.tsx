import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "sharp";
type Size = "sm" | "md" | "lg";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconPosition?: "left" | "right";
};

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-brand text-background hover:bg-brand-hover active:bg-brand-active border border-transparent",
  secondary:
    "bg-transparent text-brand border border-brand hover:bg-muted active:bg-card",
  ghost:
    "bg-transparent text-brand border border-transparent hover:bg-muted active:bg-card",
  sharp:
    "bg-brand text-background hover:bg-brand-hover active:bg-brand-active border border-transparent rounded-none",
};

const sizeStyles: Record<Size, string> = {
  sm: "h-8 px-4 text-sm gap-2",
  md: "h-10 px-5 text-base gap-2",
  lg: "h-12 px-6 text-base gap-3",
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconPosition = "right",
  className = "",
  children,
  ...props
}: Props) {
  const radius = variant === "sharp" ? "rounded-none" : "rounded-full";
  return (
    <button
      className={`group inline-flex items-center justify-center font-medium transition-[color,background-color,border-color,transform] duration-150 ease-out enabled:active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${radius} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {icon && iconPosition === "left" ? (
        <span className="transition-transform duration-150 group-hover:-translate-x-0.5">{icon}</span>
      ) : null}
      <span>{children}</span>
      {icon && iconPosition === "right" ? (
        <span className="transition-transform duration-150 group-hover:translate-x-0.5">{icon}</span>
      ) : null}
    </button>
  );
}
