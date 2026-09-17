import type { DesignerVerificationLevel } from "@/types/catalog";
import type { ProductFulfilmentType } from "@/types/product";

export const fulfilmentLabels: Record<ProductFulfilmentType, string> = {
  ready_to_wear: "Ready to wear",
  made_to_order: "Made to order",
  custom_design: "Bespoke",
};

export const verificationBadges: Record<
  DesignerVerificationLevel,
  string | null
> = {
  unverified: null,
  identity_verified: "Verified identity",
  business_verified: "Verified shop",
};

/** Deterministic swatch index for placeholder tiles when no image exists. */
export function productSwatchIndex(id: string): number {
  let hash = 0;

  for (const char of id) {
    hash = (hash + char.charCodeAt(0)) % 1000;
  }

  return hash;
}

export function parseRatingAverage(value: string): number {
  const parsed = Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}
