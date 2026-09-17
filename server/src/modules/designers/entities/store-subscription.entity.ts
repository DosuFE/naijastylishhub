import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn, timestampColumn } from '../../../common/database/columns';
import { Currency } from '../../../common/enums/payment.enum';
import {
  BillingInterval,
  StoreSubscriptionStatus,
} from '../../../common/enums/store.enum';
import { Designer } from './designer.entity';
import { StorePlan } from './store-plan.entity';

/**
 * A designer's tenancy of a store plan for a fixed term.
 *
 * Append-only in spirit: renewals create a new row rather than extending an
 * old one, so the platform keeps a complete billing history per storefront.
 */
@Entity('store_subscriptions')
@Index('idx_store_subs_designer_status', ['designerId', 'status'])
@Index('idx_store_subs_expiry', ['status', 'endsAt'])
@Index('idx_store_subs_reference', ['paymentReference'], { unique: true })
export class StoreSubscription extends BaseEntity {
  @Column({ type: 'uuid' })
  designerId: string;

  @ManyToOne(() => Designer, (designer) => designer.subscriptions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'designerId' })
  designer: Designer;

  @Column({ type: 'uuid' })
  planId: string;

  @ManyToOne(() => StorePlan, (plan) => plan.subscriptions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'planId' })
  plan: StorePlan;

  @Column({
    type: 'enum',
    enum: StoreSubscriptionStatus,
    default: StoreSubscriptionStatus.PENDING_PAYMENT,
  })
  status: StoreSubscriptionStatus;

  @Column({ type: 'enum', enum: BillingInterval })
  billingInterval: BillingInterval;

  /** Price actually charged, frozen so later plan repricing is not retroactive. */
  @Column(moneyColumn({ default: 0 }))
  amountPaid: number;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  /** Commission rate locked in at purchase, for the same reason. */
  @Column({ type: 'numeric', precision: 5, scale: 2, default: 10 })
  commissionRate: string;

  /** Idempotency key shared with the `payments` table. */
  @Column({ type: 'varchar', length: 120, unique: true })
  paymentReference: string;

  @Column(timestampColumn({ nullable: true }))
  startsAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  endsAt: Date | null;

  @Column({ type: 'boolean', default: true })
  autoRenew: boolean;

  /** Listings published under this term, checked against the plan's limit. */
  @Column({ type: 'int', default: 0 })
  listingsUsed: number;

  @Column(timestampColumn({ nullable: true }))
  cancelledAt: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cancellationReason: string | null;

  get isCurrent(): boolean {
    return (
      this.status === StoreSubscriptionStatus.ACTIVE &&
      this.endsAt !== null &&
      this.endsAt.getTime() > Date.now()
    );
  }
}
