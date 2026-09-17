import { AuditLog } from '../modules/audit/entities/audit-log.entity';
import { Brand } from '../modules/brands/entities/brand.entity';
import { Cart } from '../modules/cart/entities/cart.entity';
import { CartItem } from '../modules/cart/entities/cart-item.entity';
import { Category } from '../modules/categories/entities/category.entity';
import { Complaint } from '../modules/complaints/entities/complaint.entity';
import { ComplaintMessage } from '../modules/complaints/entities/complaint-message.entity';
import { Designer } from '../modules/designers/entities/designer.entity';
import { StorePlan } from '../modules/designers/entities/store-plan.entity';
import { StoreSubscription } from '../modules/designers/entities/store-subscription.entity';
import { Notification } from '../modules/notifications/entities/notification.entity';
import { InventoryReservation } from '../modules/inventory/entities/inventory-reservation.entity';
import { Order } from '../modules/orders/entities/order.entity';
import { OrderItem } from '../modules/orders/entities/order-item.entity';
import { OrderStatusHistory } from '../modules/orders/entities/order-status-history.entity';
import { Payment } from '../modules/payments/entities/payment.entity';
import { Product } from '../modules/products/entities/product.entity';
import { ProductImage } from '../modules/products/entities/product-image.entity';
import { ProductVariant } from '../modules/products/entities/product-variant.entity';
import { Review } from '../modules/reviews/entities/review.entity';
import { Address } from '../modules/users/entities/address.entity';
import { User } from '../modules/users/entities/user.entity';
import { WishlistItem } from '../modules/wishlist/entities/wishlist-item.entity';

/**
 * Explicit registry rather than `autoLoadEntities`, so a table exists as soon
 * as its entity is written — even before the owning feature module is wired
 * into `AppModule`.
 */
export const ENTITIES = [
  // Identity
  User,
  Address,
  Designer,

  // Store space rented by designers
  StorePlan,
  StoreSubscription,

  // Catalog
  Category,
  Brand,
  Product,
  ProductImage,
  ProductVariant,

  // Commerce
  InventoryReservation,
  Cart,
  CartItem,
  WishlistItem,
  Order,
  OrderItem,
  OrderStatusHistory,
  Payment,

  // Engagement and support
  Review,
  Complaint,
  ComplaintMessage,
  Notification,

  // Governance
  AuditLog,
];
