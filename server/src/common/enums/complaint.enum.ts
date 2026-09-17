export enum ComplaintStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  WAITING_CUSTOMER = 'waiting_customer',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

export enum ComplaintCategory {
  ORDER = 'order',
  PAYMENT = 'payment',
  DELIVERY = 'delivery',
  PRODUCT_QUALITY = 'product_quality',
  SIZING = 'sizing',
  REFUND = 'refund',
  ACCOUNT = 'account',
  OTHER = 'other',
}

export enum ComplaintPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum ComplaintAuthorType {
  CUSTOMER = 'customer',
  STAFF = 'staff',
  SYSTEM = 'system',
}
