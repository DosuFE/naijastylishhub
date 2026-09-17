"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge, PaymentStatusBadge } from "@/features/orders/components/order-status-badge";
import {
  OrdersEmptyState,
  OrdersPageSkeleton,
  OrderErrorState,
} from "@/features/orders/components/order-states";
import { useAdminOrders } from "@/features/orders/hooks/use-orders";
import { formatOrderDate } from "@/features/orders/lib/order-display";
import { orderErrorMessage } from "@/features/orders/lib/order-errors";
import { formatNaira } from "@/lib/utils";

export function AdminOrdersPageContent() {
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const status = searchParams.get("status") ?? undefined;
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminOrders({
    page,
    limit: 20,
    sortOrder: "DESC",
    ...(status ? { status: status as never } : {}),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Admin orders</h1>
        <OrdersPageSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Admin orders</h1>
        <OrderErrorState
          message={orderErrorMessage(error)}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data?.items.length) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Admin orders</h1>
        <OrdersEmptyState />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Admin orders</h1>
      <div className="mt-8 space-y-4" aria-busy={isFetching}>
        {data.items.map((order) => (
          <Card key={order.orderNumber}>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">{order.orderNumber}</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {order.customer.firstName} {order.customer.lastName} ·{" "}
                  {formatOrderDate(order.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-muted-foreground">
                <p>{order.customer.email ?? order.customer.phone ?? "No contact"}</p>
                <p className="mt-1 font-medium text-foreground">
                  {formatNaira(Number(order.total))}
                </p>
              </div>
              <Link
                href={`/admin/orders/${order.orderNumber}`}
                className={buttonVariants({ variant: "outline" })}
              >
                View order
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      {data.meta.totalPages > 1 ? (
        <nav
          className="mt-8 flex items-center justify-center gap-3"
          aria-label="Admin orders pagination"
        >
          <Link
            href={`/admin/orders?page=${Math.max(1, page - 1)}${status ? `&status=${status}` : ""}`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: page <= 1 ? "pointer-events-none opacity-50" : undefined,
            })}
          >
            <ChevronLeft className="size-4" />
            Previous
          </Link>
          <span className="text-sm text-muted-foreground">
            Page {data.meta.page} of {data.meta.totalPages}
          </span>
          <Link
            href={`/admin/orders?page=${Math.min(data.meta.totalPages, page + 1)}${status ? `&status=${status}` : ""}`}
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className:
                page >= data.meta.totalPages
                  ? "pointer-events-none opacity-50"
                  : undefined,
            })}
          >
            Next
            <ChevronRight className="size-4" />
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
