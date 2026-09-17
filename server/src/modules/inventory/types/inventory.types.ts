import { InventoryReservationStatus } from '../../../common/enums/inventory.enum';

export interface InventoryReservationItem {
  variantId: string;
  quantity: number;
  /** Optional order linkage for future checkout flows. */
  orderId?: string | null;
  /** Optional TTL for abandoned-checkout sweeps. */
  expiresAt?: Date | null;
}

export interface InventoryReservationRecord {
  id: string;
  variantId: string;
  quantity: number;
  status: InventoryReservationStatus;
  orderId: string | null;
  expiresAt: Date | null;
}

export interface InventoryReservationResult {
  reservations: InventoryReservationRecord[];
}

export interface InventoryReservationMutationInput {
  reservationIds: string[];
}

export interface InventoryVariantSnapshot {
  id: string;
  productId: string;
  stock: number;
  reservedStock: number;
  isActive: boolean;
  fulfilmentType: string;
}
