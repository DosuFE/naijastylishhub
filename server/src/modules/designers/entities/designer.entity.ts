import {
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { moneyColumn, timestampColumn } from '../../../common/database/columns';
import {
  DesignerStatus,
  DesignerVerificationLevel,
} from '../../../common/enums/designer.enum';
import type { Product } from '../../products/entities/product.entity';
import { User } from '../../users/entities/user.entity';
import type { StoreSubscription } from './store-subscription.entity';

/**
 * A designer storefront. Modelled up front (even though Phase 15 ships later)
 * so products can carry a seller from day one and the platform never needs a
 * single-store to marketplace rewrite.
 */
@Entity('designers')
@Index('idx_designers_slug', ['slug'], { unique: true })
@Index('idx_designers_user', ['userId'], { unique: true })
@Index('idx_designers_status', ['status'])
export class Designer extends SoftDeletableEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @OneToOne(() => User, (user) => user.designerProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 150 })
  storeName: string;

  @Column({ type: 'varchar', length: 170, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  logoUrl: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  bannerUrl: string | null;

  @Column({
    type: 'enum',
    enum: DesignerStatus,
    default: DesignerStatus.PENDING,
  })
  status: DesignerStatus;

  @Column({
    type: 'enum',
    enum: DesignerVerificationLevel,
    default: DesignerVerificationLevel.UNVERIFIED,
  })
  verificationLevel: DesignerVerificationLevel;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  contactPhone: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  whatsappNumber: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  instagramHandle: string | null;

  /** Platform take rate as a percentage, e.g. 12.50. */
  @Column({ type: 'numeric', precision: 5, scale: 2, default: 10 })
  commissionRate: string;

  @Column(moneyColumn({ default: 0 }))
  totalEarnings: number;

  @Column(moneyColumn({ default: 0 }))
  pendingPayout: number;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0 })
  ratingAverage: string;

  @Column({ type: 'int', default: 0 })
  ratingCount: number;

  @Column({ type: 'int', default: 0 })
  totalOrders: number;

  @Column({ type: 'int', default: 0 })
  productCount: number;

  /** Typical turnaround for made-to-order pieces, surfaced at checkout. */
  @Column({ type: 'int', default: 7 })
  averageLeadTimeDays: number;

  @Column({ type: 'boolean', default: true })
  isAcceptingOrders: boolean;

  @Column(timestampColumn({ nullable: true }))
  approvedAt: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  rejectionReason: string | null;

  // ---------- Rented space ----------

  /**
   * Denormalised pointer to the tenancy currently granting publish rights.
   * The subscription rows remain the source of truth; this exists so the
   * common "can this store publish?" check is a single read.
   */
  @Column({ type: 'uuid', nullable: true })
  activeSubscriptionId: string | null;

  @Column(timestampColumn({ nullable: true }))
  spaceExpiresAt: Date | null;

  @OneToMany(
    'StoreSubscription',
    (subscription: StoreSubscription) => subscription.designer,
  )
  subscriptions: StoreSubscription[];

  @OneToMany('Product', (product: Product) => product.designer)
  products: Product[];

  /**
   * A storefront may only publish while its space is paid for. Approval alone
   * is not enough — that is the difference between this and a free-for-all.
   */
  get hasActiveSpace(): boolean {
    return (
      this.activeSubscriptionId !== null &&
      this.spaceExpiresAt !== null &&
      this.spaceExpiresAt.getTime() > Date.now()
    );
  }
}
