"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { CatalogErrorState } from "@/components/catalog/catalog-states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CartEmptyState, CartPageSkeleton } from "@/features/cart/components/cart-states";
import { useCart } from "@/features/cart/hooks/use-cart";
import {
  CheckoutAddressSection,
  CheckoutOrderSummary,
} from "@/features/checkout/components/checkout-sections";
import { useAddresses } from "@/features/checkout/hooks/use-addresses";
import { useSubmitCheckout } from "@/features/checkout/hooks/use-checkout";
import { useInitializePayment } from "@/features/checkout/hooks/use-initialize-payment";
import { checkoutErrorMessage } from "@/features/checkout/lib/checkout-errors";
import { paymentErrorMessage } from "@/features/checkout/lib/payment-errors";
import type { CheckoutResult } from "@/types/checkout";
import { formatNaira } from "@/lib/utils";

export function CheckoutPageContent() {
  const { data: cart, isLoading: cartLoading, isError: cartError, error: cartLoadError, refetch } =
    useCart({ enabled: true, refetchOnMount: "always" });
  const { data: addresses = [], isLoading: addressesLoading } = useAddresses();
  const submitCheckout = useSubmitCheckout();
  const initializePayment = useInitializePayment();
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressSavedMessage, setAddressSavedMessage] = useState(false);

  const defaultAddressId = useMemo(() => {
    const preferred =
      addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;

    return preferred?.id ?? null;
  }, [addresses]);

  const effectiveSelectedAddressId = selectedAddressId ?? defaultAddressId;

  function handleAddressCreated(address: { id: string }) {
    setSelectedAddressId(address.id);
    setShowAddressForm(false);
    setAddressSavedMessage(true);
  }

  if (cartLoading || addressesLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Checkout</h1>
        <div className="mt-8">
          <CartPageSkeleton />
        </div>
      </div>
    );
  }

  if (cartError || !cart) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Checkout</h1>
        <div className="mt-8">
          <CatalogErrorState
            message={checkoutErrorMessage(cartLoadError ?? new Error("Unknown error"))}
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Checkout</h1>
        <div className="mt-8">
          <CartEmptyState />
        </div>
      </div>
    );
  }

  if (checkoutResult) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Checkout</h1>

        <Card className="mt-8 max-w-2xl">
          <CardHeader>
            <CardTitle>Order created — payment pending</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Your order has been created. Payment will be collected in the next step.
            </p>
            <div className="rounded-lg border border-border bg-secondary/40 px-4 py-4">
              <p>
                <span className="text-muted-foreground">Order number:</span>{" "}
                <span className="font-medium">{checkoutResult.orderNumber}</span>
              </p>
              <p className="mt-2">
                <span className="text-muted-foreground">Payment reference:</span>{" "}
                <span className="font-medium">{checkoutResult.paymentReference}</span>
              </p>
              <p className="mt-2">
                <span className="text-muted-foreground">Total:</span>{" "}
                <span className="font-medium">{formatNaira(Number(checkoutResult.total))}</span>
              </p>
              <p className="mt-2">
                <span className="text-muted-foreground">Status:</span>{" "}
                <span className="font-medium capitalize">{checkoutResult.status}</span>
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={initializePayment.isPending}
              onClick={() => {
                void handlePayNow(checkoutResult.orderNumber);
              }}
            >
              {initializePayment.isPending ? "Starting payment..." : "Pay now"}
            </Button>
            {initializePayment.isError && (
              <p className="w-full text-sm text-destructive" role="alert">
                {paymentErrorMessage(initializePayment.error)}
              </p>
            )}
            <Link href="/cart" className={buttonVariants({ variant: "outline", fullWidth: true })}>
              Back to cart
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline", fullWidth: true })}>
              Continue shopping
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const shipping = 0;
  const total = cart.subtotal + shipping;
  const canSubmit =
    Boolean(effectiveSelectedAddressId) &&
    !showAddressForm &&
    !submitCheckout.isPending;

  async function handlePayNow(orderNumber: string) {
    try {
      const result = await initializePayment.mutateAsync({ orderNumber });
      window.location.assign(result.authorizationUrl);
    } catch {
      // Error state comes from mutation state.
    }
  }

  async function handleSubmit() {
    if (!effectiveSelectedAddressId) {
      return;
    }

    try {
      const result = await submitCheckout.mutateAsync({
        addressId: effectiveSelectedAddressId,
        idempotencyKey: crypto.randomUUID(),
      });

      setCheckoutResult(result);
    } catch {
      // Error state comes from mutation state.
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Checkout</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Review your delivery details and submit your order.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px] lg:items-start">
        <section className="space-y-6">
          <div>
            <h2 className="font-display text-xl font-semibold">Delivery address</h2>
            <div className="mt-4">
              <CheckoutAddressSection
                addresses={addresses}
                selectedAddressId={effectiveSelectedAddressId}
                onSelectAddress={(addressId) => {
                  setSelectedAddressId(addressId);
                  setAddressSavedMessage(false);
                }}
                disabled={submitCheckout.isPending}
                showAddForm={showAddressForm}
                onShowAddForm={() => {
                  setShowAddressForm(true);
                  setAddressSavedMessage(false);
                }}
                onHideAddForm={() => setShowAddressForm(false)}
                onAddressCreated={handleAddressCreated}
                addressSavedMessage={addressSavedMessage}
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold">Order items</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {cart.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-lg border border-border px-4 py-3"
                >
                  <div>
                    <p className="font-medium">{item.product.name}</p>
                    {item.variant && (
                      <p className="text-muted-foreground">
                        {item.variant.size} · {item.variant.color}
                      </p>
                    )}
                    <p className="text-muted-foreground">Qty {item.quantity}</p>
                  </div>
                  <p className="font-medium">{formatNaira(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Card className="lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle>Order summary</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckoutOrderSummary
              itemCount={cart.itemCount}
              subtotal={cart.subtotal}
              shipping={shipping}
              total={total}
            />
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            {submitCheckout.isError && (
              <p className="text-sm text-destructive" role="alert">
                {checkoutErrorMessage(submitCheckout.error)}
              </p>
            )}

            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={!canSubmit}
              onClick={() => {
                void handleSubmit();
              }}
            >
              {submitCheckout.isPending ? "Submitting checkout..." : "Submit checkout"}
            </Button>

            <Link href="/cart" className={buttonVariants({ variant: "outline", fullWidth: true })}>
              Back to cart
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
