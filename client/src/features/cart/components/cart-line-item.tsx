"use client";

import Link from "next/link";
import { AlertTriangle, Minus, Plus, Trash2 } from "lucide-react";

import { ProductMedia } from "@/components/catalog/product-media";
import { Button } from "@/components/ui/button";
import { catalogRoutes } from "@/config/catalog-routes";
import {
  canIncreaseQuantity,
  maxAllowedQuantity,
} from "@/features/cart/lib/cart-display";
import { useRemoveCartItem, useUpdateCartItem } from "@/features/cart/hooks/use-cart";
import { fulfilmentLabels } from "@/lib/catalog-display";
import { ApiError } from "@/lib/api-client";
import { cn, formatNaira } from "@/lib/utils";
import type { CartItemResponse } from "@/types/cart";

function mutationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't update this item. Please try again.";
}

export function CartLineItem({
  item,
  className,
}: {
  item: CartItemResponse;
  className?: string;
}) {
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const isUpdating =
    updateItem.isPending && updateItem.variables?.itemId === item.id;
  const isRemoving =
    removeItem.isPending && removeItem.variables === item.id;
  const mutationError =
    (updateItem.isError && updateItem.variables?.itemId === item.id
      ? updateItem.error
      : null) ??
    (removeItem.isError && removeItem.variables === item.id
      ? removeItem.error
      : null);

  const maxQty = maxAllowedQuantity(item);

  return (
    <li
      className={cn(
        "flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row",
        !item.inStock && "opacity-90",
        className,
      )}
    >
      <Link
        href={catalogRoutes.product(item.product.slug)}
        className="shrink-0 self-start"
      >
        <ProductMedia
          productId={item.product.id}
          label={item.product.name}
          imageUrl={item.product.imageUrl}
          altText={item.product.name}
          className="size-24 rounded-lg sm:size-28"
        />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={catalogRoutes.product(item.product.slug)}
              className="font-medium hover:text-primary hover:underline"
            >
              {item.product.name}
            </Link>

            {item.variant && (
              <p className="mt-1 text-sm text-muted-foreground">
                {item.variant.size} · {item.variant.color}
              </p>
            )}

            <p className="mt-1 text-xs text-muted-foreground">
              {fulfilmentLabels[item.product.fulfilmentType]}
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${item.product.name} from cart`}
            disabled={isRemoving || isUpdating}
            onClick={() => removeItem.mutate(item.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>

        {item.priceChanged && (
          <div
            className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-xs text-foreground"
            role="status"
          >
            <p className="inline-flex items-center gap-1.5 font-medium">
              <AlertTriangle className="size-3.5 text-warning" aria-hidden />
              Price updated since you added this item
            </p>
            <p className="mt-1 text-muted-foreground">
              Was {formatNaira(item.unitPrice)} · now{" "}
              {formatNaira(item.currentUnitPrice)} each
            </p>
          </div>
        )}

        {!item.inStock && (
          <p className="mt-3 text-sm font-medium text-destructive" role="alert">
            This item is no longer fully available at the requested quantity.
            {item.availableStock !== null && item.availableStock > 0
              ? ` Only ${item.availableStock} left.`
              : " It may be out of stock."}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center rounded-lg border border-border">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Decrease quantity"
              disabled={isUpdating || item.quantity <= 1}
              onClick={() =>
                updateItem.mutate({
                  itemId: item.id,
                  input: { quantity: item.quantity - 1 },
                })
              }
            >
              <Minus className="size-4" />
            </Button>
            <span
              className="grid min-w-10 place-items-center px-2 text-sm font-medium"
              aria-live="polite"
            >
              {item.quantity}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Increase quantity"
              disabled={
                isUpdating || !canIncreaseQuantity(item) || item.quantity >= maxQty
              }
              onClick={() =>
                updateItem.mutate({
                  itemId: item.id,
                  input: { quantity: item.quantity + 1 },
                })
              }
            >
              <Plus className="size-4" />
            </Button>
          </div>

          <div className="text-right">
            <p className="font-display text-lg font-bold">
              {formatNaira(item.lineTotal)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatNaira(item.unitPrice)} each
            </p>
          </div>
        </div>

        {mutationError && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {mutationErrorMessage(mutationError)}
          </p>
        )}
      </div>
    </li>
  );
}
