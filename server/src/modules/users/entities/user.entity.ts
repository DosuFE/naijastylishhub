import { Column, Entity, Index, OneToMany, OneToOne } from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { UserGender } from '../../../common/enums/user.enum';
import type { Cart } from '../../cart/entities/cart.entity';
import type { Complaint } from '../../complaints/entities/complaint.entity';
import type { Designer } from '../../designers/entities/designer.entity';
import type { Notification } from '../../notifications/entities/notification.entity';
import type { Order } from '../../orders/entities/order.entity';
import type { Review } from '../../reviews/entities/review.entity';
import type { WishlistItem } from '../../wishlist/entities/wishlist-item.entity';
import { Address } from './address.entity';

@Entity('users')
@Index('idx_users_email', ['email'], { unique: true })
@Index('idx_users_phone_unique', ['phone'], {
  unique: true,
  where: '"phone" IS NOT NULL AND "deletedAt" IS NULL',
})
export class User extends SoftDeletableEntity {
  @Column({
    type: 'varchar',
    length: 100,
  })
  firstName: string;

  @Column({
    type: 'varchar',
    length: 100,
  })
  lastName: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  email: string | null;

  /** Stored in E.164 form (`+234...`) by `normalizeNigerianPhone`. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  /** Never selected by default; repositories must opt in explicitly. */
  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  passwordHash: string | null;

  @Column({ type: 'enum', enum: Role, default: Role.CUSTOMER })
  role: Role;

  @Column({ type: 'enum', enum: AuthProvider, default: AuthProvider.LOCAL })
  provider: AuthProvider;

  @Column({ type: 'varchar', length: 255, nullable: true })
  providerId: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatarUrl: string | null;

  @Column({ type: 'enum', enum: UserGender, default: UserGender.UNDISCLOSED })
  gender: UserGender;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: string | null;

  @Column({ type: 'boolean', default: false })
  isEmailVerified: boolean;

  @Column({ type: 'boolean', default: false })
  isPhoneVerified: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isBlocked: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  blockedReason: string | null;

  @Column({ type: 'boolean', default: true })
  acceptsMarketingEmails: boolean;

  @Column(timestampColumn({ nullable: true }))
  lastLoginAt: Date | null;

  /**
   * Any refresh token issued before this instant is rejected. Set on
   * "logout all devices" and on password change so a leaked token dies even
   * if its Redis session was missed.
   */
  @Column(timestampColumn({ nullable: true }))
  tokensInvalidBefore: Date | null;

  @Column(timestampColumn({ nullable: true }))
  passwordChangedAt: Date | null;

  // ---------- Relations ----------

  @OneToMany(() => Address, (address) => address.user, {
    cascade: ['soft-remove'],
  })
  addresses: Address[];

  @OneToOne('Designer', (designer: Designer) => designer.user)
  designerProfile: Designer | null;

  @OneToOne('Cart', (cart: Cart) => cart.user)
  cart: Cart | null;

  @OneToMany('Order', (order: Order) => order.user)
  orders: Order[];

  @OneToMany('Review', (review: Review) => review.user)
  reviews: Review[];

  @OneToMany('WishlistItem', (item: WishlistItem) => item.user)
  wishlistItems: WishlistItem[];

  @OneToMany('Complaint', (complaint: Complaint) => complaint.user)
  complaints: Complaint[];

  @OneToMany('Notification', (notification: Notification) => notification.user)
  notifications: Notification[];

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }
}
