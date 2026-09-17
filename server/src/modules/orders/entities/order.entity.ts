import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { moneyColumn, timestampColumn } from '../../../common/database/columns';
import {
  FulfilmentMethod,
  OrderStatus,
} from '../../../common/enums/order.enum';
import { Currency } from '../../../common/enums/payment.enum';
import type { Payment } from '../../payments/entities/payment.entity';
import { User } from '../../users/entities/user.entity';
import { OrderItem } from './order-item.entity';
import { OrderStatusHistory } from './order-status-history.entity';

/** Address frozen at checkout time; the customer's saved address may change later. */
export interface AddressSnapshot {
  recipientName: string;
  phone: string;
  alternatePhone?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode?: string | null;
  country: string;
  landmark?: string | null;
  deliveryInstructions?: string | null;
}

@Entity('orders')
@Index('idx_orders_number', ['orderNumber'], { unique: true })
@Index('idx_orders_user', ['userId', 'createdAt'])
@Index('idx_orders_status', ['status'])
@Index('idx_orders_status_created', ['status', 'createdAt'])
export class Order extends SoftDeletableEntity {
  /** Human-quotable reference, e.g. `NSH-4K2P9QXA`. */
  @Column({ type: 'varchar', length: 20, unique: true })
  orderNumber: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.orders, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  // ---------- Money ----------
  // Every component is stored, never recomputed on read, so a historical
  // order still reconciles after prices or shipping rates change.

  @Column(moneyColumn())
  subtotal: number;

  @Column(moneyColumn({ default: 0 }))
  discountTotal: number;

  @Column(moneyColumn({ default: 0 }))
  shippingFee: number;

  @Column(moneyColumn({ default: 0 }))
  taxTotal: number;

  @Column(moneyColumn())
  grandTotal: number;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  @Column({ type: 'varchar', length: 40, nullable: true })
  couponCode: string | null;

  // ---------- Fulfilment ----------

  @Column({
    type: 'enum',
    enum: FulfilmentMethod,
    default: FulfilmentMethod.DELIVERY,
  })
  fulfilmentMethod: FulfilmentMethod;

  @Column({ type: 'jsonb' })
  shippingAddress: AddressSnapshot;

  @Column({ type: 'jsonb', nullable: true })
  billingAddress: AddressSnapshot | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  courierName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  trackingNumber: string | null;

  @Column(timestampColumn({ nullable: true }))
  estimatedDeliveryAt: Date | null;

  // ---------- Notes ----------

  @Column({ type: 'text', nullable: true })
  customerNote: string | null;

  /** Staff-only; never serialised to a customer-facing response. */
  @Column({ type: 'text', nullable: true })
  internalNote: string | null;

  // ---------- Lifecycle timestamps ----------

  @Column(timestampColumn({ nullable: true }))
  paidAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  processingAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  shippedAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  deliveredAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  cancelledAt: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cancellationReason: string | null;

  @Column(timestampColumn({ nullable: true }))
  refundedAt: Date | null;

  @Column(moneyColumn({ default: 0 }))
  refundedAmount: number;

  // ---------- Relations ----------

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];

  @OneToMany(() => OrderStatusHistory, (history) => history.order, {
    cascade: true,
  })
  statusHistory: OrderStatusHistory[];

  @OneToMany('Payment', (payment: Payment) => payment.order)
  payments: Payment[];
}
