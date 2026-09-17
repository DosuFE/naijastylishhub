"use client";

import { AlertCircle, PackageOpen, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-muted/60",
        className,
      )}
    />
  );
}

export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
    >
      <SkeletonBlock className="aspect-square w-full rounded-none" />
      <div className="space-y-2 p-3">
        <SkeletonBlock className="h-3 w-16" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-4/5" />
        <SkeletonBlock className="mt-4 h-6 w-24" />
        <SkeletonBlock className="h-3 w-32" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4",
        className,
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <ProductCardSkeleton className="h-full" />
        </li>
      ))}
    </ul>
  );
}

export function ProductShelfSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:-mx-6 sm:px-6",
        className,
      )}
    >
      <ul className="flex snap-x snap-mandatory gap-4">
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            className="w-[15rem] shrink-0 snap-start sm:w-[16rem]"
          >
            <ProductCardSkeleton className="h-full" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DesignerCardSkeleton() {
  return (
    <div className="flex h-full gap-4 rounded-xl border border-border bg-card p-5">
      <SkeletonBlock className="size-14 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-3 w-full" />
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="mt-2 h-3 w-40" />
      </div>
    </div>
  );
}

export function CatalogEmptyState({
  title = "Nothing here yet",
  message = "Check back soon — new pieces are added regularly.",
  className,
}: {
  title?: string;
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <PackageOpen className="size-10 text-muted-foreground" aria-hidden />
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function CatalogErrorState({
  message = "We couldn't load this section. Please try again.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center",
        className,
      )}
      role="alert"
    >
      <AlertCircle className="size-10 text-destructive" aria-hidden />
      <p className="mt-4 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={onRetry}
        >
          <RefreshCw className="size-4" />
          Try again
        </Button>
      )}
    </div>
  );
}
