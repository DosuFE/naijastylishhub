import { describe, expect, it } from "vitest";

import { getAdminNextOrderStatuses } from "@/features/admin/orders/lib/admin-order-transitions";
import {
  formatOrderStatus,
  formatPaymentStatus,
} from "@/features/orders/lib/order-display";

describe("order display helpers", () => {
  it("formats order and payment statuses", () => {
    expect(formatOrderStatus("processing")).toBe("Processing");
    expect(formatPaymentStatus("successful")).toBe("Successful");
    expect(formatPaymentStatus(null)).toBe("Unknown");
  });
});

describe("admin order transitions", () => {
  it("exposes only the next valid fulfillment statuses", () => {
    expect(getAdminNextOrderStatuses("processing")).toEqual(["shipped"]);
    expect(getAdminNextOrderStatuses("shipped")).toEqual(["delivered"]);
    expect(getAdminNextOrderStatuses("delivered")).toEqual([]);
  });
});
