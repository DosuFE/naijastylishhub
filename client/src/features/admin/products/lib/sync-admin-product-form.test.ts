import { describe, expect, it, vi } from "vitest";
import type { UseFormReturn } from "react-hook-form";

import { syncAdminProductEditForm } from "@/features/admin/products/lib/sync-admin-product-form";
import type { AdminProductEditFormValues } from "@/schemas/admin-product.schema";
import type { AdminProductDetail } from "@/types/admin-product";

function createFormStub(isDirty: boolean) {
  const reset = vi.fn();

  return {
    reset,
    formState: { isDirty },
  } as unknown as UseFormReturn<AdminProductEditFormValues>;
}

const product = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  name: "Agbada",
  variants: [],
  tags: [],
} as AdminProductDetail;

describe("syncAdminProductEditForm", () => {
  it("skips reset while the form is dirty", () => {
    const form = createFormStub(true);

    syncAdminProductEditForm(form, product);

    expect(form.reset).not.toHaveBeenCalled();
  });

  it("resets when forced after a successful save", () => {
    const form = createFormStub(true);

    syncAdminProductEditForm(form, product, { force: true });

    expect(form.reset).toHaveBeenCalled();
  });
});
