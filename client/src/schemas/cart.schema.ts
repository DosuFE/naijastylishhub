import { z } from "zod";

/** Mirrors server cart quantity bounds. */
export const MAX_CART_ITEM_QUANTITY = 99;

export const MAX_CART_NOTE_LENGTH = 500;

export const MAX_EMBROIDERY_TEXT_LENGTH = 120;

export const MAX_FABRIC_CHOICE_LENGTH = 120;

export const MAX_STYLE_NOTES_LENGTH = 500;

export const MAX_REFERENCE_IMAGE_URLS = 5;

const measurementField = z.coerce
  .number()
  .min(0)
  .max(300)
  .optional();

export const bodyMeasurementsSchema = z.object({
  chest: measurementField,
  waist: measurementField,
  hips: measurementField,
  shoulder: measurementField,
  sleeveLength: measurementField,
  neck: measurementField,
  topLength: measurementField,
  trouserLength: measurementField,
  thigh: measurementField,
  ankle: measurementField,
  bust: measurementField,
  underBust: measurementField,
  dressLength: measurementField,
  height: measurementField,
});

export const itemCustomizationSchema = z.object({
  measurements: bodyMeasurementsSchema.optional(),
  fabricChoice: z.string().max(MAX_FABRIC_CHOICE_LENGTH).optional(),
  embroideryText: z.string().max(MAX_EMBROIDERY_TEXT_LENGTH).optional(),
  embroideryColor: z.string().max(40).optional(),
  styleNotes: z.string().max(MAX_STYLE_NOTES_LENGTH).optional(),
  referenceImageUrls: z
    .array(z.string().url().max(500))
    .max(MAX_REFERENCE_IMAGE_URLS)
    .optional(),
});

export const addToCartFormSchema = z.object({
  variantId: z.string().uuid().optional(),
  quantity: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_CART_ITEM_QUANTITY),
  customization: itemCustomizationSchema.optional(),
  note: z.string().max(MAX_CART_NOTE_LENGTH).optional(),
});

export type AddToCartFormValues = z.infer<typeof addToCartFormSchema>;

export function validateAddToCartInput(
  values: AddToCartFormValues,
  options: {
    requiresVariant: boolean;
    requiresMeasurements: boolean;
  },
): { ok: true; data: AddToCartFormValues } | { ok: false; message: string } {
  if (options.requiresVariant && !values.variantId) {
    return { ok: false, message: "Please select a size and colour." };
  }

  if (
    options.requiresMeasurements &&
    !hasAnyMeasurement(values.customization?.measurements)
  ) {
    return {
      ok: false,
      message: "Please provide at least one body measurement.",
    };
  }

  const parsed = addToCartFormSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid cart details.",
    };
  }

  return { ok: true, data: parsed.data };
}

function hasAnyMeasurement(
  measurements: z.infer<typeof bodyMeasurementsSchema> | undefined,
): boolean {
  if (!measurements) {
    return false;
  }

  return Object.values(measurements).some(
    (value) => value !== undefined && value !== null,
  );
}
