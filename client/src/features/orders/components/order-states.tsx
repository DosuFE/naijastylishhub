"use client";

import { CatalogEmptyState, CatalogErrorState } from "@/components/catalog/catalog-states";

export function OrdersPageSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-28 animate-pulse rounded-xl border border-border bg-card"
        />
      ))}
    </div>
  );
}

export function OrdersEmptyState() {
  return (
    <CatalogEmptyState
      title="No orders yet"
      message="When you complete a purchase, your orders will appear here."
      className="mt-8"
    />
  );
}

export function OrderDetailSkeleton() {
  return (
    <div className="mt-8 space-y-6">
      <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
      <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
    </div>
  );
}

export function OrderErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <CatalogErrorState message={message} onRetry={onRetry} className="mt-8" />
  );
}
