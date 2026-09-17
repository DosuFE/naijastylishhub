import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ className, hasError, ...props }: InputProps) {
  return (
    <input
      // Announces the invalid state to screen readers, not just visually.
      aria-invalid={hasError || undefined}
      className={cn(
        "h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground transition-colors",
        "placeholder:text-muted-foreground",
        "hover:border-brand-300 focus:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-60",
        hasError && "border-destructive focus:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
