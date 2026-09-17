import type { OrderStatus, PaymentStatus } from "@/types/order";

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending",
  successful: "Successful",
  failed: "Failed",
  abandoned: "Abandoned",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
};

export function formatOrderStatus(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

export function formatPaymentStatus(status: PaymentStatus | null): string {
  if (!status) {
    return "Unknown";
  }

  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function formatOrderDate(value: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatAddressLines(address: {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  country: string;
  postalCode?: string | null;
}): string[] {
  const lines = [address.addressLine1];

  if (address.addressLine2) {
    lines.push(address.addressLine2);
  }

  lines.push(
    `${address.city}, ${address.state}${address.postalCode ? ` ${address.postalCode}` : ""}`,
    address.country,
  );

  return lines;
}
