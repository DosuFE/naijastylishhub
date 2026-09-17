import { z } from "zod";

const uuidSchema = z.string().uuid("Enter a valid seller user id");

function numericField(min: number, message: string) {
  return z.preprocess(
    (value) => (value === "" || value == null ? undefined : Number(value)),
    z.number({ error: message }).min(min, message),
  );
}

function optionalNumericField(min: number) {
  return z.preprocess(
    (value) => (value === "" || value == null ? undefined : Number(value)),
    z.number().min(min).optional(),
  );
}

export const adminProductVariantSchema = z.object({
  size: z.string().max(40).optional(),
  color: z.string().max(60).optional(),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Use a hex color like #1D4ED8")
    .optional()
    .or(z.literal("")),
  price: optionalNumericField(0),
  stock: z.preprocess(
    (value) => Number(value ?? 0),
    z.number().int().min(0),
  ),
  weightGrams: optionalNumericField(0),
});

export type AdminProductVariantFormValues = z.infer<
  typeof adminProductVariantSchema
>;

const productCoreSchema = z.object({
  name: z.string().min(5, "Name must be at least 5 characters").max(200),
  shortDescription: z.string().max(320).optional().or(z.literal("")),
  description: z.string().max(5000).optional().or(z.literal("")),
  basePrice: numericField(1, "Price must be at least ₦1"),
  discountPrice: optionalNumericField(0),
  categoryId: uuidSchema,
  brandId: z.string().uuid().optional().or(z.literal("")),
  gender: z.enum(["men", "women", "unisex", "boys", "girls"]).optional(),
  fulfilmentType: z
    .enum(["ready_to_wear", "made_to_order", "custom_design"])
    .optional(),
  material: z.string().max(120).optional().or(z.literal("")),
  careInstructions: z.string().max(1000).optional().or(z.literal("")),
  deliveryFee: optionalNumericField(0),
  locationState: z.string().max(100).optional().or(z.literal("")),
  productionDays: z.preprocess(
    (value) => (value === "" || value == null ? undefined : Number(value)),
    z.number().int().min(0).optional(),
  ),
  isCustomizable: z.boolean().optional(),
  requiresMeasurements: z.boolean().optional(),
  tagsInput: z.string().max(500).optional().or(z.literal("")),
  variants: z.array(adminProductVariantSchema).max(60),
});

function discountPriceRefinement(
  values: { basePrice: number; discountPrice?: number },
  ctx: z.RefinementCtx,
) {
  if (
    values.discountPrice != null &&
    values.discountPrice > values.basePrice
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Discount price cannot exceed base price",
      path: ["discountPrice"],
    });
  }
}

export const adminProductCreateSchema = productCoreSchema
  .extend({
    sellerUserId: uuidSchema,
  })
  .superRefine(discountPriceRefinement);

export type AdminProductCreateFormValues = z.infer<
  typeof adminProductCreateSchema
>;

export const adminProductEditSchema =
  productCoreSchema.superRefine(discountPriceRefinement);

export type AdminProductEditFormValues = z.infer<typeof adminProductEditSchema>;

export function parseTagsInput(tagsInput?: string): string[] | undefined {
  if (!tagsInput?.trim()) {
    return undefined;
  }

  const tags = tagsInput
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 15);

  return tags.length ? tags : undefined;
}

export function formatTagsInput(tags: string[] | undefined): string {
  return tags?.join(", ") ?? "";
}

export function toVariantPayload(
  variants: AdminProductVariantFormValues[],
): AdminProductVariantFormValues[] {
  return variants.map((variant) => ({
    size: variant.size?.trim() || undefined,
    color: variant.color?.trim() || undefined,
    colorHex: variant.colorHex?.trim() || undefined,
    price: variant.price,
    stock: variant.stock,
    weightGrams: variant.weightGrams,
  }));
}
