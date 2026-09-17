import { describe, expect, it } from "vitest";

import {
  createAddressSchema,
  toCreateAddressPayload,
} from "@/schemas/address.schema";

const validAddress = {
  label: "Home",
  recipientName: "Ada Okafor",
  phone: "08031234567",
  alternatePhone: "",
  addressLine1: "12 Admiralty Way",
  addressLine2: "",
  city: "Lekki",
  state: "Lagos",
  postalCode: "",
  landmark: "",
  deliveryInstructions: "",
};

describe("createAddressSchema", () => {
  it("accepts a valid Nigerian delivery address", () => {
    const result = createAddressSchema.safeParse(validAddress);

    expect(result.success).toBe(true);
  });

  it("requires recipient name, phone, street, city, and state", () => {
    const result = createAddressSchema.safeParse({
      ...validAddress,
      recipientName: "",
      phone: "",
      addressLine1: "",
      city: "",
      state: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid Nigerian phone numbers", () => {
    const result = createAddressSchema.safeParse({
      ...validAddress,
      phone: "12345",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid Nigerian states", () => {
    const result = createAddressSchema.safeParse({
      ...validAddress,
      state: "Invalid State",
    });

    expect(result.success).toBe(false);
  });
});

describe("toCreateAddressPayload", () => {
  it("maps form values to the shipping address API payload", () => {
    expect(toCreateAddressPayload(validAddress, { isDefault: true })).toEqual({
      type: "shipping",
      recipientName: "Ada Okafor",
      phone: "08031234567",
      addressLine1: "12 Admiralty Way",
      city: "Lekki",
      state: "Lagos",
      country: "Nigeria",
      label: "Home",
      isDefault: true,
    });
  });
});
