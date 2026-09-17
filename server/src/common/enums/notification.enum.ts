export enum NotificationChannel {
  IN_APP = 'in_app',
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
}

export enum NotificationStatus {
  QUEUED = 'queued',
  SENT = 'sent',
  FAILED = 'failed',
  READ = 'read',
}

export enum NotificationType {
  ACCOUNT_CREATED = 'account_created',
  EMAIL_VERIFIED = 'email_verified',
  PASSWORD_CHANGED = 'password_changed',
  NEW_DEVICE_LOGIN = 'new_device_login',
  ORDER_CONFIRMED = 'order_confirmed',
  PAYMENT_SUCCESSFUL = 'payment_successful',
  PAYMENT_FAILED = 'payment_failed',
  ORDER_PROCESSING = 'order_processing',
  ORDER_SHIPPED = 'order_shipped',
  ORDER_DELIVERED = 'order_delivered',
  ORDER_CANCELLED = 'order_cancelled',
  REFUND_PROCESSED = 'refund_processed',
  COMPLAINT_UPDATED = 'complaint_updated',
  REVIEW_REQUEST = 'review_request',
  PRICE_DROP = 'price_drop',
  BACK_IN_STOCK = 'back_in_stock',
}
