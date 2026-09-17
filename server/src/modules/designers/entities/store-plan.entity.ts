import { Column, Entity, Index, OneToMany } from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { moneyColumn } from '../../../common/database/columns';
import { Currency } from '../../../common/enums/payment.enum';
import { StorePlanTier } from '../../../common/enums/store.enum';
import type { StoreSubscription } from './store-subscription.entity';

/**
 * A rentable space on the marketplace.
 *
 * Sellers buy a plan before they can publish, which is what keeps the
 * catalogue curated. Pricing lives in the database rather than in code so
 * commercial terms can change without a deploy.
 */
@Entity('store_plans')
@Index('idx_store_plans_slug', ['slug'], { unique: true })
@Index('idx_store_plans_active', ['isActive'])
export class StorePlan extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'enum', enum: StorePlanTier })
  tier: StorePlanTier;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column(moneyColumn({ default: 0 }))
  priceMonthly: number;

  /** Usually discounted against twelve months of `priceMonthly`. */
  @Column(moneyColumn({ default: 0 }))
  priceYearly: number;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  /** Null means unlimited listings. */
  @Column({ type: 'int', nullable: true })
  listingLimit: number | null;

  @Column({ type: 'int', default: 5 })
  imagesPerListing: number;

  /**
   * Take rate for this tier. More expensive space buys a lower commission,
   * so high-volume brands are not penalised twice.
   */
  @Column({ type: 'numeric', precision: 5, scale: 2, default: 10 })
  commissionRate: string;

  /** Slots in the homepage "featured brands" rail included with the plan. */
  @Column({ type: 'int', default: 0 })
  featuredSlots: number;

  @Column({ type: 'boolean', default: false })
  hasAnalytics: boolean;

  @Column({ type: 'boolean', default: false })
  hasPrioritySupport: boolean;

  @Column({ type: 'boolean', default: false })
  hasCustomStorefront: boolean;

  /** Badge shown on the storefront, e.g. `Flagship brand`. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  badgeLabel: string | null;

  /** Free-text selling points rendered on the pricing table. */
  @Column({ type: 'simple-array', nullable: true })
  highlights: string[] | null;

  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isMostPopular: boolean;

  @OneToMany(
    'StoreSubscription',
    (subscription: StoreSubscription) => subscription.plan,
  )
  subscriptions: StoreSubscription[];
}
