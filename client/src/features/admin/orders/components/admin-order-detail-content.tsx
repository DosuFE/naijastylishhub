"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

import { AdminInlineNotice } from "@/features/admin/components/admin-inline-notice";
import { ProductMedia } from "@/components/catalog/product-media";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminNextOrderStatuses } from "@/features/admin/orders/lib/admin-order-transitions";
import { OrderStatusBadge, PaymentStatusBadge } from "@/features/orders/components/order-status-badge";
import {
  OrderDetailSkeleton,
  OrderErrorState,
} from "@/features/orders/components/order-states";
import {
  useAdminOrder,
  useUpdateAdminOrderStatus,
} from "@/features/orders/hooks/use-orders";
import {
  formatAddressLines,
  formatOrderDate,
  formatOrderStatus,
} from "@/features/orders/lib/order-display";
import { orderErrorMessage } from "@/features/orders/lib/order-errors";
import { ApiError } from "@/lib/api-client";
import { formatNaira } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

export function AdminOrderDetailContent({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const { data: order, isLoading, isError, error, refetch } =
    useAdminOrder(orderNumber);
  const updateStatus = useUpdateAdminOrderStatus(orderNumber);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "">("");
  const [note, setNote] = useState("");
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <Link
          href="/admin/orders"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
        >
          <ArrowLeft className="size-4" />
          Back to admin orders
        </Link>
        <OrderDetailSkeleton />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <Link
          href="/admin/orders"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
        >
          <ArrowLeft className="size-4" />
          Back to admin orders
        </Link>
        <OrderErrorState
          message={orderErrorMessage(error)}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const nextStatuses = getAdminNextOrderStatuses(order.status);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <Link
        href="/admin/orders"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "mb-4" })}
      >
        <ArrowLeft className="size-4" />
        Back to admin orders
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">{order.orderNumber}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {order.customer.firstName} {order.customer.lastName}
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
                    <p className="mt-2 text-sm">
                      Qty {item.quantity} · {formatNaira(Number(item.unitPrice))}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status history</CardTitle>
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
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">
                {order.customer.firstName} {order.customer.lastName}
              </p>
              {order.customer.email ? (
                <p className="text-muted-foreground">{order.customer.email}</p>
              ) : null}
              {order.customer.phone ? (
                <p className="text-muted-foreground">{order.customer.phone}</p>
              ) : null}
              {order.paymentReference ? (
                <p className="pt-2 text-muted-foreground">
                  Payment ref: {order.paymentReference}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery address</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{order.shippingAddress.recipientName}</p>
              {formatAddressLines(order.shippingAddress).map((line) => (
                <p key={line} className="text-muted-foreground">
                  {line}
                </p>
              ))}
            </CardContent>
          </Card>

          {nextStatuses.length ? (
            <Card>
              <CardHeader>
                <CardTitle>Update status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <select
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  value={selectedStatus}
                  onChange={(event) =>
                    setSelectedStatus(event.target.value as OrderStatus | "")
                  }
                >
                  <option value="">Select next status</option>
                  {nextStatuses.map((status) => (
                    <option key={status} value={status}>
                      {formatOrderStatus(status)}
                    </option>
                  ))}
                </select>
                <textarea
                  className="min-h-24 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Optional note for status history"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                {statusSuccess ? (
                  <AdminInlineNotice variant="success" message={statusSuccess} />
                ) : null}
                {updateStatus.isError ? (
                  <AdminInlineNotice
                    variant="error"
                    message={
                      updateStatus.error instanceof ApiError
                        ? updateStatus.error.message
                        : "Could not update order status."
                    }
                  />
                ) : null}
                <Button
                  type="button"
                  fullWidth
                  disabled={!selectedStatus || updateStatus.isPending}
                  onClick={() => {
                    if (!selectedStatus) {
                      return;
                    }

                    setStatusSuccess(null);
                    updateStatus.mutate(
                      {
                        status: selectedStatus,
                        note: note.trim() || undefined,
                      },
                      {
                        onSuccess: () => {
                          setSelectedStatus("");
                          setNote("");
                          setStatusSuccess("Order status updated.");
                        },
                      },
                    );
                  }}
                >
                  {updateStatus.isPending ? "Updating..." : "Update order status"}
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
