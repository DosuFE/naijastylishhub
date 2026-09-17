import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function AuthShell({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const showHeader = Boolean(title ?? description);

  return (
    <section
      className={cn(
        "mx-auto w-full max-w-md px-4 py-8 sm:px-6 sm:py-12",
        className,
      )}
      aria-labelledby={title ? "auth-shell-title" : undefined}
    >
      <Card className="w-full">
        {showHeader && (
          <CardHeader className="space-y-2 text-center sm:text-left">
            {title && (
              <h1
                id="auth-shell-title"
                className="font-display text-2xl font-bold leading-tight sm:text-3xl"
              >
                {title}
              </h1>
            )}
            {description && (
              <CardDescription className="text-base">{description}</CardDescription>
            )}
          </CardHeader>
        )}

        <CardContent className={cn(!showHeader && "pt-6")}>{children}</CardContent>
      </Card>
    </section>
  );
}
