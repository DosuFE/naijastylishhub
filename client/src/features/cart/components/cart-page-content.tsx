"use client";

import { CatalogErrorState } from "@/components/catalog/catalog-states";
import { CartEmptyState, CartPageSkeleton } from "@/features/cart/components/cart-states";
import { CartLineItem } from "@/features/cart/components/cart-line-item";
import { CartSummary } from "@/features/cart/components/cart-summary";
import { useCart } from "@/features/cart/hooks/use-cart";
import { ApiError } from "@/lib/api-client";

function cartErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load your cart. Please try again.";
}

export function CartPageContent() {
  const { data: cart, isLoading, isError, error, refetch } = useCart({
    enabled: true,
    refetchOnMount: "always",
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Your bag</h1>
        <div className="mt-8">
          <CartPageSkeleton />
        </div>
      </div>
    );
  }

  if (isError || !cart) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Your bag</h1>
        <div className="mt-8">
          <CatalogErrorState
            message={cartErrorMessage(error ?? new Error("Unknown error"))}
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Your bag</h1>
        <div className="mt-8">
          <CartEmptyState />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Your bag</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
        {cart.isGuest && " · Guest bag saved on this device"}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px] lg:items-start">
        <ul className="space-y-4" aria-label="Cart items">
          {cart.items.map((item) => (
            <CartLineItem key={item.id} item={item} />
          ))}
        </ul>

        <CartSummary cart={cart} />
      </div>
    </div>
  );
}
