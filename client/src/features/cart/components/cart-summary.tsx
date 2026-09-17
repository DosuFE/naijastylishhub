"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { buildProtectedRouteLoginRedirect } from "@/features/auth/lib/build-protected-route-login-redirect";
import { cartHasPriceChanges } from "@/features/cart/lib/cart-display";
import { useClearCart } from "@/features/cart/hooks/use-cart";
import { cn, formatNaira } from "@/lib/utils";
import type { CartResponse } from "@/types/cart";

export function CartSummary({
  cart,
  className,
}: {
  cart: CartResponse;
  className?: string;
}) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const clearCart = useClearCart();
  const hasPriceChanges = cartHasPriceChanges(cart);
  const canCheckout = cart.items.length > 0;

  function handleProceedToCheckout() {
    if (!canCheckout) {
      return;
    }

    if (!isAuthenticated) {
      const redirectTo = buildProtectedRouteLoginRedirect("/checkout");

      router.push(redirectTo ?? "/login");
      return;
    }

    router.push("/checkout");
  }

  return (
    <Card className={cn("lg:sticky lg:top-24", className)}>
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
        <p className="text-sm text-muted-foreground">
          {cart.itemCount} {cart.itemCount === 1 ? "item" : "items"}
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {hasPriceChanges && (
          <div
            className="rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm"
            role="status"
          >
            <p className="inline-flex items-center gap-2 font-medium">
              <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
              Some prices changed since items were added.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Totals use the price locked in when each item was added.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="font-display text-xl font-bold">
            {formatNaira(cart.subtotal)}
          </span>
        </div>
      </CardContent>

      <CardFooter className="flex flex-col gap-3">
        <Button
          type="button"
          fullWidth
          disabled={!canCheckout}
          onClick={handleProceedToCheckout}
        >
          Proceed to checkout
        </Button>

        <Link
          href="/categories"
          className={buttonVariants({ variant: "outline", fullWidth: true })}
        >
          Continue shopping
        </Link>

        {cart.items.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={clearCart.isPending}
            onClick={() => clearCart.mutate()}
          >
            Clear cart
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
