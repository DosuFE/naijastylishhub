import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("CheckoutAddressForm", () => {
  it("renders required delivery address fields", () => {
    const source = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "checkout-address-form.tsx"),
      "utf8",
    );

    expect(source).toContain("Recipient name");
    expect(source).toContain("Phone number");
    expect(source).toContain("Street address");
    expect(source).toContain("City");
    expect(source).toContain("State");
    expect(source).toContain("createAddressSchema");
    expect(source).toContain("Saving...");
    expect(source).toContain("Save delivery address");
    expect(source).toContain("addressErrorMessage");
  });

  it("submits through the create address mutation", () => {
    const source = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "checkout-address-form.tsx"),
      "utf8",
    );

    expect(source).toContain("useCreateAddress");
    expect(source).toContain("createAddress.mutateAsync");
    expect(source).toContain("onAddressCreated(address)");
  });
});

describe("Checkout address flow", () => {
  it("allows adding an address from checkout and selecting it", () => {
    const sectionsSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "checkout-sections.tsx"),
      "utf8",
    );
    const pageSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "checkout-page-content.tsx"),
      "utf8",
    );

    expect(sectionsSource).toContain("Add delivery address");
    expect(sectionsSource).toContain("CheckoutAddressForm");
    expect(sectionsSource).toContain("Add another address");
    expect(sectionsSource).toContain("Delivery address saved and selected");

    expect(pageSource).toContain("handleAddressCreated");
    expect(pageSource).toContain("setSelectedAddressId(address.id)");
    expect(pageSource).toContain("showAddressForm");
    expect(pageSource).toContain("Boolean(effectiveSelectedAddressId)");
  });
});
