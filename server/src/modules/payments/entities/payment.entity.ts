import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn, timestampColumn } from '../../../common/database/columns';
import {
  Currency,
  PaymentProvider,
  PaymentStatus,
} from '../../../common/enums/payment.enum';
import { Order } from '../../orders/entities/order.entity';
import { User } from '../../users/entities/user.entity';

@Entity('payments')
// `reference` is what we send to the provider and what comes back on the
// webhook. The unique constraint is the idempotency guarantee: a webhook
// delivered twice can never produce a second payment row.
@Index('idx_payments_reference', ['reference'], { unique: true })
@Index('idx_payments_provider_reference', ['providerReference'], {
  unique: true,
  where: '"providerReference" IS NOT NULL',
})
@Index('idx_payments_order', ['orderId'])
@Index('idx_payments_user', ['userId', 'createdAt'])
@Index('idx_payments_status', ['status'])
export class Payment extends BaseEntity {
  @Column({ type: 'varchar', length: 100, unique: true })
  reference: string;

  /** Provider-side transaction id, only known after verification. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  providerReference: string | null;

  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, (order) => order.payments, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: PaymentProvider })
  provider: PaymentProvider;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column(moneyColumn())
  amount: number;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  /** Provider fee, needed to reconcile settlement against gross revenue. */
  @Column(moneyColumn({ default: 0 }))
  providerFee: number;

  @Column(moneyColumn({ default: 0 }))
  refundedAmount: number;

  /** card, bank_transfer, ussd, qr, mobile_money — reported by the provider. */
  @Column({ type: 'varchar', length: 40, nullable: true })
  channel: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  authorizationUrl: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  accessCode: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  failureReason: string | null;

  @Column(timestampColumn({ nullable: true }))
  paidAt: Date | null;

  /**
   * Set only after a server-to-server verification call succeeded. A payment
   * is never trusted on the strength of a client redirect alone.
   */
  @Column(timestampColumn({ nullable: true }))
  verifiedAt: Date | null;

  /** Provider event id, used to discard duplicate webhook deliveries. */
  @Column({ type: 'varchar', length: 150, nullable: true })
  webhookEventId: string | null;

  @Column({ type: 'jsonb', nullable: true, select: false })
  initializeResponse: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true, select: false })
  verificationResponse: Record<string, unknown> | null;
}
