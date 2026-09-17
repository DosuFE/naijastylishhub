import { formatTagsInput } from "@/schemas/admin-product.schema";
import type { AdminProductEditFormValues } from "@/schemas/admin-product.schema";
import type { AdminProductDetail } from "@/types/admin-product";
import type {
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from "@/types/admin-product";
import type { AdminProductCreateFormValues } from "@/schemas/admin-product.schema";
import {
  parseTagsInput,
  toVariantPayload,
} from "@/schemas/admin-product.schema";

export const DEFAULT_VARIANT_ROW = {
  size: "One size",
  color: "",
  colorHex: "",
  stock: 0,
} as const;

export function mapProductToEditFormValues(
  product: AdminProductDetail,
): AdminProductEditFormValues {
  return {
    name: product.name,
    shortDescription: product.shortDescription ?? "",
    description: product.description ?? "",
    basePrice: Number(product.basePrice),
    discountPrice: product.discountPrice
      ? Number(product.discountPrice)
      : undefined,
    categoryId: product.category?.id ?? "",
    brandId: product.brand?.id ?? "",
    gender: undefined,
    fulfilmentType: undefined,
    material: "",
    careInstructions: "",
    tagsInput: formatTagsInput(product.tags),
    variants:
      product.variants.length > 0
        ? product.variants.map((variant) => ({
            size: variant.size,
            color: variant.color,
            colorHex: variant.colorHex ?? "",
            price: variant.price ? Number(variant.price) : undefined,
            stock: variant.stock,
          }))
        : [{ ...DEFAULT_VARIANT_ROW }],
  };
}

function cleanOptionalId(value?: string): string | undefined {
  return value?.trim() ? value : undefined;
}

function buildProductBody(
  values: AdminProductCreateFormValues | AdminProductEditFormValues,
) {
  return {
    name: values.name.trim(),
    shortDescription: values.shortDescription?.trim() || undefined,
    description: values.description?.trim() || undefined,
    basePrice: values.basePrice,
    discountPrice: values.discountPrice,
    categoryId: values.categoryId,
    brandId: cleanOptionalId(values.brandId),
    gender: values.gender,
    fulfilmentType: values.fulfilmentType,
    material: values.material?.trim() || undefined,
    careInstructions: values.careInstructions?.trim() || undefined,
    deliveryFee: values.deliveryFee,
    locationState: values.locationState?.trim() || undefined,
    productionDays: values.productionDays,
    isCustomizable: values.isCustomizable,
    requiresMeasurements: values.requiresMeasurements,
    tags: parseTagsInput(values.tagsInput),
    variants: toVariantPayload(values.variants),
  };
}

export function buildCreatePayload(
  values: AdminProductCreateFormValues,
): CreateAdminProductPayload {
  return {
    sellerUserId: values.sellerUserId,
    ...buildProductBody(values),
  };
}

export function buildUpdatePayload(
  values: AdminProductEditFormValues,
): UpdateAdminProductPayload {
  return buildProductBody(values);
}
