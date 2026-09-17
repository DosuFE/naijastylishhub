"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { useCartItemCount } from "@/features/cart/hooks/use-cart";
import { cn } from "@/lib/utils";

export function CartBadge({ className }: { className?: string }) {
  const itemCount = useCartItemCount();
  const showBadge = itemCount > 0;

  return (
    <Link
      href="/cart"
      aria-label={showBadge ? `Cart, ${itemCount} items` : "Cart"}
      className={cn(
        "relative grid size-10 place-items-center rounded-lg text-foreground hover:bg-secondary",
        className,
      )}
    >
      <ShoppingCart className="size-5" />
      {showBadge && (
        <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-highlight px-1 text-[10px] font-bold text-white">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Link>
  );
}
