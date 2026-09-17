import type { OrderStatus, PaymentStatus } from "@/types/order";

import { Badge } from "@/components/ui/badge";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const variant =
    status === "delivered"
      ? "success"
      : status === "cancelled" || status === "refunded"
        ? "destructive"
        : status === "shipped"
          ? "info"
          : status === "processing" || status === "paid"
            ? "brand"
            : "outline";

  return (
    <Badge variant={variant} className="capitalize">
      {status.replaceAll("_", " ")}
    </Badge>
  );
}

export function PaymentStatusBadge({
  status,
}: {
  status: PaymentStatus | null;
}) {
  if (!status) {
    return <Badge variant="outline">Unknown</Badge>;
  }

  const variant =
    status === "successful"
      ? "success"
      : status === "failed" || status === "abandoned"
        ? "destructive"
        : status === "pending"
          ? "warning"
          : "outline";

  return (
    <Badge variant={variant} className="capitalize">
      {status.replaceAll("_", " ")}
    </Badge>
  );
}
