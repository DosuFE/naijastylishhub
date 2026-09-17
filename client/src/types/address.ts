export type AddressType = "shipping" | "billing";

export interface Address {
  id: string;
  label: string | null;
  type: AddressType;
  recipientName: string;
  phone: string;
  alternatePhone: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string | null;
  country: string;
  landmark: string | null;
  deliveryInstructions: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}
