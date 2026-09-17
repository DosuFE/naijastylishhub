import { z } from "zod";

import {
  DEFAULT_COUNTRY,
  NIGERIAN_PHONE_REGEX,
  NIGERIAN_STATES,
} from "@/config/nigeria";

const optionalPhone = z
  .string()
  .regex(NIGERIAN_PHONE_REGEX, "Enter a valid Nigerian phone number")
  .optional()
  .or(z.literal(""));

const optionalText = (max: number) =>
  z.string().max(max).optional().or(z.literal(""));

/**
 * Mirrors CreateAddressDto on the NestJS API for instant client feedback.
 * The server re-validates every field.
 */
export const createAddressSchema = z.object({
  label: optionalText(60),
  recipientName: z
    .string()
    .min(1, "Recipient name is required")
    .max(150, "Recipient name is too long"),
  phone: z
    .string()
    .min(1, "Phone number is required")
    .regex(NIGERIAN_PHONE_REGEX, "Enter a valid Nigerian phone number"),
  alternatePhone: optionalPhone,
  addressLine1: z
    .string()
    .min(1, "Street address is required")
    .max(255, "Street address is too long"),
  addressLine2: optionalText(255),
  city: z
    .string()
    .min(1, "City is required")
    .max(100, "City is too long"),
  state: z
    .string()
    .min(1, "State is required")
    .refine(
      (value) => NIGERIAN_STATES.includes(value as (typeof NIGERIAN_STATES)[number]),
      "Select a valid Nigerian state",
    ),
  postalCode: optionalText(20),
  landmark: optionalText(255),
  deliveryInstructions: optionalText(2000),
});

export type CreateAddressFormInput = z.infer<typeof createAddressSchema>;

export type CreateAddressPayload = {
  type: "shipping";
  recipientName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  country: string;
  alternatePhone?: string;
  addressLine2?: string;
  postalCode?: string;
  landmark?: string;
  deliveryInstructions?: string;
  label?: string;
  isDefault?: boolean;
};

export function toCreateAddressPayload(
  values: CreateAddressFormInput,
  options?: { isDefault?: boolean },
): CreateAddressPayload {
  const payload: CreateAddressPayload = {
    type: "shipping",
    recipientName: values.recipientName.trim(),
    phone: values.phone.trim(),
    addressLine1: values.addressLine1.trim(),
    city: values.city.trim(),
    state: values.state,
    country: DEFAULT_COUNTRY,
  };

  const label = values.label?.trim();
  const addressLine2 = values.addressLine2?.trim();
  const alternatePhone = values.alternatePhone?.trim();
  const postalCode = values.postalCode?.trim();
  const landmark = values.landmark?.trim();
  const deliveryInstructions = values.deliveryInstructions?.trim();

  if (label) payload.label = label;
  if (addressLine2) payload.addressLine2 = addressLine2;
  if (alternatePhone) payload.alternatePhone = alternatePhone;
  if (postalCode) payload.postalCode = postalCode;
  if (landmark) payload.landmark = landmark;
  if (deliveryInstructions) payload.deliveryInstructions = deliveryInstructions;
  if (options?.isDefault) payload.isDefault = true;

  return payload;
}
