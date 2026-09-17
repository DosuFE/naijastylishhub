import type { CreateAdminProductPayload } from "@/types/admin-product";

function appendOptional(
  formData: FormData,
  key: string,
  value: string | number | boolean | undefined,
) {
  if (value === undefined || value === null || value === "") {
    return;
  }

  formData.append(key, String(value));
}

export function buildAdminProductCreateFormData(
  payload: CreateAdminProductPayload,
  images: File[] = [],
): FormData {
  const formData = new FormData();

  formData.append("sellerUserId", payload.sellerUserId);
  formData.append("name", payload.name);
  formData.append("basePrice", String(payload.basePrice));
  formData.append("categoryId", payload.categoryId);

  appendOptional(formData, "shortDescription", payload.shortDescription);
  appendOptional(formData, "description", payload.description);
  appendOptional(formData, "discountPrice", payload.discountPrice);
  appendOptional(formData, "brandId", payload.brandId);
  appendOptional(formData, "gender", payload.gender);
  appendOptional(formData, "style", payload.style);
  appendOptional(formData, "fulfilmentType", payload.fulfilmentType);
  appendOptional(formData, "material", payload.material);
  appendOptional(formData, "careInstructions", payload.careInstructions);
  appendOptional(formData, "deliveryFee", payload.deliveryFee);
  appendOptional(formData, "locationState", payload.locationState);
  appendOptional(formData, "productionDays", payload.productionDays);
  appendOptional(formData, "isCustomizable", payload.isCustomizable);
  appendOptional(
    formData,
    "requiresMeasurements",
    payload.requiresMeasurements,
  );

  if (payload.tags?.length) {
    formData.append("tags", JSON.stringify(payload.tags));
  }

  if (payload.variants?.length) {
    formData.append("variants", JSON.stringify(payload.variants));
  }

  for (const file of images) {
    formData.append("images", file);
  }

  return formData;
}

export function buildAdminProductImagesFormData(images: File[]): FormData {
  const formData = new FormData();

  for (const file of images) {
    formData.append("images", file);
  }

  return formData;
}
