import type { Currency } from "./catalog";
import type { ProductFulfilmentType } from "./product";

/** Body measurements captured for made-to-order and custom pieces (inches). */
export interface BodyMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  shoulder?: number;
  sleeveLength?: number;
  neck?: number;
  topLength?: number;
  trouserLength?: number;
  thigh?: number;
  ankle?: number;
  bust?: number;
  underBust?: number;
  dressLength?: number;
  height?: number;
}

/** Personalisation snapshot stored on a cart line. */
export interface ItemCustomization {
  measurements?: BodyMeasurements;
  fabricChoice?: string;
  embroideryText?: string;
  embroideryColor?: string;
  styleNotes?: string;
  referenceImageUrls?: string[];
}

export interface CartItemProductSnapshot {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  fulfilmentType: ProductFulfilmentType;
}

export interface CartItemVariantSnapshot {
  id: string;
  size: string;
  color: string;
  isActive: boolean;
}

export interface CartItemResponse {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  currentUnitPrice: number;
  priceChanged: boolean;
  lineTotal: number;
  customization: ItemCustomization | null;
  note: string | null;
  product: CartItemProductSnapshot;
  variant: CartItemVariantSnapshot | null;
  availableStock: number | null;
  inStock: boolean;
}

export interface CartResponse {
  id: string;
  currency: Currency;
  itemCount: number;
  subtotal: number;
  items: CartItemResponse[];
  isGuest: boolean;
  expiresAt: string | null;
}

export interface AddCartItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
  customization?: ItemCustomization;
  note?: string;
}

export interface UpdateCartItemInput {
  quantity?: number;
  customization?: ItemCustomization | null;
  note?: string | null;
}
