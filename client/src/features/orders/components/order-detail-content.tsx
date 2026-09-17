"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductMedia } from "@/components/catalog/product-media";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge, PaymentStatusBadge } from "@/features/orders/components/order-status-badge";
import {
  OrderDetailSkeleton,
  OrderErrorState,
} from "@/features/orders/components/order-states";
import { useOrder } from "@/features/orders/hooks/use-orders";
import {
  formatAddressLines,
  formatOrderDate,
  formatOrderStatus,
} from "@/features/orders/lib/order-display";
import { orderErrorMessage } from "@/features/orders/lib/order-errors";
import { formatNaira } from "@/lib/utils";

export function OrderDetailContent({ orderNumber }: { orderNumber: string }) {
  const { data: order, isLoading, isError, error, refetch } = useOrder(orderNumber);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <Link
          href="/orders"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
        >
          <ArrowLeft className="size-4" />
          Back to orders
        </Link>
        <OrderDetailSkeleton />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <Link
          href="/orders"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
        >
          <ArrowLeft className="size-4" />
          Back to orders
        </Link>
        <OrderErrorState
          message={orderErrorMessage(error)}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <Link
        href="/orders"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
      >
        <ArrowLeft className="size-4" />
        Back to orders
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">{order.orderNumber}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Placed {formatOrderDate(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.map((item, index) => (
                <div
                  key={`${item.productName}-${index}`}
                  className="flex gap-4 border-b border-border pb-4 last:border-b-0 last:pb-0"
                >
                  <ProductMedia
                    productId={item.sku ?? item.productName}
                    label={item.productName}
                    imageUrl={item.productImageUrl}
                    altText={item.productName}
                    className="size-20 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.productName}</p>
                    {(item.variantSize || item.variantColor) && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[item.variantSize, item.variantColor].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="mt-2 text-sm">
                      Qty {item.quantity} · {formatNaira(Number(item.unitPrice))} each
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {formatNaira(Number(item.lineTotal))}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-4">
                {order.statusHistory.map((entry, index) => (
                  <li key={`${entry.toStatus}-${entry.createdAt}-${index}`} className="relative pl-6">
                    <span className="absolute left-0 top-1.5 size-2 rounded-full bg-brand-500" />
                    <p className="font-medium capitalize">
                      {formatOrderStatus(entry.toStatus)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatOrderDate(entry.createdAt)}
                    </p>
                    {entry.note ? (
                      <p className="mt-1 text-sm text-muted-foreground">{entry.note}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatNaira(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{formatNaira(Number(order.shipping))}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-medium">
                <span>Total</span>
                <span>{formatNaira(Number(order.total))}</span>
              </div>
              {order.paidAt ? (
                <p className="pt-2 text-muted-foreground">
                  Paid {formatOrderDate(order.paidAt)}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{order.shippingAddress.recipientName}</p>
              <p className="text-muted-foreground">{order.shippingAddress.phone}</p>
              {formatAddressLines(order.shippingAddress).map((line) => (
                <p key={line} className="text-muted-foreground">
                  {line}
                </p>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
