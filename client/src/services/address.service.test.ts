import { beforeEach, describe, expect, it, vi } from "vitest";

import { addressService } from "@/services/address.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("addressService", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("lists saved addresses", async () => {
    apiRequest.mockResolvedValue([]);

    await addressService.listAddresses();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/users/me/addresses",
    });
  });

  it("creates a shipping address", async () => {
    apiRequest.mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      type: "shipping",
    });

    await addressService.createAddress({
      type: "shipping",
      recipientName: "Ada Okafor",
      phone: "08031234567",
      addressLine1: "12 Admiralty Way",
      city: "Lekki",
      state: "Lagos",
      country: "Nigeria",
      isDefault: true,
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/users/me/addresses",
      data: {
        type: "shipping",
        recipientName: "Ada Okafor",
        phone: "08031234567",
        addressLine1: "12 Admiralty Way",
        city: "Lekki",
        state: "Lagos",
        country: "Nigeria",
        isDefault: true,
      },
    });
  });
});
