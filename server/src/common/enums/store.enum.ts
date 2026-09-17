/**
 * Tiers of store space a designer rents before they can list.
 *
 * Named after the physical Nigerian market the platform mirrors: a trader
 * takes a stall, grows into a shop, and eventually holds a showroom.
 */
export enum StorePlanTier {
  STALL = 'stall',
  SHOP = 'shop',
  SHOWROOM = 'showroom',
}

export enum BillingInterval {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
}

export enum StoreSubscriptionStatus {
  /** Space reserved, awaiting payment confirmation from the provider. */
  PENDING_PAYMENT = 'pending_payment',
  ACTIVE = 'active',
  /** Term ended without renewal — listings are hidden, not deleted. */
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  /** Revoked by an admin, e.g. for policy breach. */
  SUSPENDED = 'suspended',
}
