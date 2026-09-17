export enum InventoryReservationStatus {
  ACTIVE = 'active',
  RELEASED = 'released',
  COMMITTED = 'committed',
  EXPIRED = 'expired',
}

/** Terminal reservation states — no further transitions allowed. */
export const TERMINAL_INVENTORY_RESERVATION_STATUSES: readonly InventoryReservationStatus[] =
  [
    InventoryReservationStatus.RELEASED,
    InventoryReservationStatus.COMMITTED,
    InventoryReservationStatus.EXPIRED,
  ];
