"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { buildProtectedRouteLoginRedirect } from "@/features/auth/lib/build-protected-route-login-redirect";
import { usePaymentStatus } from "@/features/checkout/hooks/use-payment-status";
import {
  shouldEnablePaymentStatusPolling,
  shouldShowPaymentCallbackAuthError,
} from "@/features/checkout/lib/payment-callback-auth";
import { paymentErrorMessage } from "@/features/checkout/lib/payment-errors";
import { parsePaymentReferenceFromSearchParams } from "@/features/checkout/lib/parse-payment-reference";
import { queryKeys } from "@/lib/query-client";
import { formatNaira } from "@/lib/utils";

export function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { isAuthenticated, isInitializing } = useAuth();
  const reference = useMemo(
    () => parsePaymentReferenceFromSearchParams((name) => searchParams.get(name)),
    [searchParams],
  );
  const pollEnabled = shouldEnablePaymentStatusPolling({
    reference,
    isInitializing,
    isAuthenticated,
  });
  const showAuthError = shouldShowPaymentCallbackAuthError({
    reference,
    isInitializing,
    isAuthenticated,
  });
  const loginHref =
    buildProtectedRouteLoginRedirect(pathname, searchParams) ?? "/login";

  const paymentStatus = usePaymentStatus(reference, pollEnabled);

  useEffect(() => {
    if (paymentStatus.data?.status === "paid") {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    }
  }, [paymentStatus.data?.status, queryClient]);

  if (!reference) {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Invalid payment link</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          This payment link is missing or incomplete.
        </CardContent>
        <CardFooter>
          <Link href="/checkout" className={buttonVariants({ fullWidth: true })}>
            Back to checkout
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (showAuthError) {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Sign in to confirm your payment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-destructive" role="alert">
            Your session could not be restored after returning from Paystack. Sign in to
            confirm this payment.
          </p>
          <p className="text-muted-foreground">
            Your payment reference is still attached to this page. After signing in, we
            will continue confirming your payment automatically.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Link href={loginHref} className={buttonVariants({ fullWidth: true })}>
            Sign in
          </Link>
          <Link href="/checkout" className={buttonVariants({ variant: "outline", fullWidth: true })}>
            Back to checkout
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (paymentStatus.isLoading || (paymentStatus.data?.status === "pending" && !paymentStatus.isPollExhausted)) {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Confirming your payment...</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground" role="status" aria-live="polite">
          Please wait while we confirm your payment with Paystack.
        </CardContent>
      </Card>
    );
  }

  if (paymentStatus.data?.status === "pending" && paymentStatus.isPollExhausted) {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Payment is still being confirmed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p role="status">
            Your payment is still being confirmed. This can take a little longer during busy periods.
          </p>
          <p>
            If you completed payment on Paystack, you can check again in a moment or view your orders shortly.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="button" fullWidth onClick={() => paymentStatus.refetch()}>
            Check again
          </Button>
          <Link href="/orders" className={buttonVariants({ variant: "outline", fullWidth: true })}>
            View orders
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (paymentStatus.isError) {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Payment confirmation failed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-destructive" role="alert">
            {paymentErrorMessage(paymentStatus.error)}
          </p>
          <p className="text-muted-foreground">
            If you completed payment on Paystack, wait a moment and refresh this page.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="button" fullWidth onClick={() => paymentStatus.refetch()}>
            Check again
          </Button>
          <Link href="/checkout" className={buttonVariants({ variant: "outline", fullWidth: true })}>
            Back to checkout
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (paymentStatus.data?.status === "failed") {
    return (
      <Card className="mt-8 max-w-2xl">
        <CardHeader>
          <CardTitle>Payment failed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>Your payment was not completed. Your cart is still available if you want to try again.</p>
          <p>
            <span className="text-foreground">Order number:</span>{" "}
            {paymentStatus.data.orderNumber}
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Link href="/checkout" className={buttonVariants({ variant: "primary", fullWidth: true })}>
            Return to checkout
          </Link>
          <Link href="/cart" className={buttonVariants({ variant: "outline", fullWidth: true })}>
            Back to cart
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="mt-8 max-w-2xl">
      <CardHeader>
        <CardTitle>Payment successful</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Thank you. Your payment has been confirmed and your order is being processed.
        </p>
        <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-4">
          <p>
            <span className="text-muted-foreground">Order number:</span>{" "}
            <span className="font-medium">{paymentStatus.data?.orderNumber}</span>
          </p>
          <p className="mt-2">
            <span className="text-muted-foreground">Payment reference:</span>{" "}
            <span className="font-medium">{paymentStatus.data?.reference}</span>
          </p>
          <p className="mt-2">
            <span className="text-muted-foreground">Amount:</span>{" "}
            <span className="font-medium">
              {formatNaira(Number(paymentStatus.data?.amount ?? 0))}
            </span>
          </p>
          <p className="mt-2">
            <span className="text-muted-foreground">Order status:</span>{" "}
            <span className="font-medium capitalize">{paymentStatus.data?.orderStatus}</span>
          </p>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-3 sm:flex-row">
        <Link href="/" className={buttonVariants({ variant: "primary", fullWidth: true })}>
          Continue shopping
        </Link>
        <Link
          href={`/orders/${paymentStatus.data?.orderNumber ?? ""}`}
          className={buttonVariants({ variant: "outline", fullWidth: true })}
        >
          View order
        </Link>
      </CardFooter>
    </Card>
  );
}

export function PaymentCallbackShell() {
  return (
    <Suspense
      fallback={
        <Card className="mt-8 max-w-2xl">
          <CardHeader>
            <CardTitle>Confirming your payment...</CardTitle>
          </CardHeader>
        </Card>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}
