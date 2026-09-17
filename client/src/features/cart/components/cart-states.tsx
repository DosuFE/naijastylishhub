"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-xl bg-muted/60", className)} />
  );
}

export function CartPageSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="flex gap-4 rounded-xl border border-border bg-card p-4"
        >
          <SkeletonBlock className="size-24 shrink-0 rounded-lg sm:size-28" />
          <div className="min-w-0 flex-1 space-y-3">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-3 w-1/3" />
            <SkeletonBlock className="h-8 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CartEmptyState({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center",
        className,
      )}
    >
      <ShoppingBag className="size-12 text-muted-foreground" aria-hidden />
      <h2 className="mt-4 font-display text-xl font-semibold">Your bag is empty</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Discover Nigerian fashion from designers across the marketplace.
      </p>
      <Link
        href="/categories"
        className={buttonVariants({ variant: "primary", size: "md", className: "mt-6" })}
      >
        Start shopping
      </Link>
    </div>
  );
}
