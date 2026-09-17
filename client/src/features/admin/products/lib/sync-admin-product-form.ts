import type { UseFormReturn } from "react-hook-form";

import { mapProductToEditFormValues } from "@/features/admin/products/lib/map-admin-product-form";
import type { AdminProductEditFormValues } from "@/schemas/admin-product.schema";
import type { AdminProductDetail } from "@/types/admin-product";

/**
 * Loads server product into the edit form without clobbering in-progress edits
 * when detail refetches (e.g. after image upload).
 */
export function syncAdminProductEditForm(
  form: UseFormReturn<AdminProductEditFormValues>,
  product: AdminProductDetail,
  options: { force?: boolean } = {},
) {
  if (!options.force && form.formState.isDirty) {
    return;
  }

  form.reset(mapProductToEditFormValues(product));
}
