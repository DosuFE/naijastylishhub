import type { InputHTMLAttributes, LabelHTMLAttributes, SelectHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  hasError,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }) {
  return (
    <select
      aria-invalid={hasError || undefined}
      className={cn(
        "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground transition-colors",
        "hover:border-brand-300 focus:border-primary focus:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-60",
        hasError && "border-destructive focus:border-destructive",
        className,
      )}
      {...props}
    />
  );
}

export function Checkbox({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "size-4 rounded border border-input accent-primary",
        className,
      )}
      {...props}
    />
  );
}
