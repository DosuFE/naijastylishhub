import type { ItemCustomization } from '../../../common/interfaces/customization.interface';
import type { Currency } from '../../../common/enums/payment.enum';
import type { ProductFulfilmentType } from '../../../common/enums/product.enum';

export type CartOwnerContext =
  { kind: 'user'; userId: string } | { kind: 'guest'; sessionId: string };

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

export interface CartMutationResult {
  cart: CartResponse;
  sessionRotated?: boolean;
}

export interface ResolvedCartSession {
  sessionId: string;
  isNew: boolean;
  rotated: boolean;
}
