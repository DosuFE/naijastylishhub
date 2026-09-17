import {
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import { Currency } from '../../../common/enums/payment.enum';
import { User } from '../../users/entities/user.entity';
import { CartItem } from './cart-item.entity';

/**
 * PostgreSQL is the durable cart; Redis only caches the rendered view.
 * Guest carts are keyed by `sessionId` and merged into the user cart on login.
 */
@Entity('carts')
@Index('idx_carts_user', ['userId'], {
  unique: true,
  where: '"userId" IS NOT NULL',
})
@Index('idx_carts_session', ['sessionId'], {
  unique: true,
  where: '"sessionId" IS NOT NULL',
})
@Index('idx_carts_expires', ['expiresAt'], {
  where: '"expiresAt" IS NOT NULL',
})
export class Cart extends BaseEntity {
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @OneToOne(() => User, (user) => user.cart, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'userId' })
  user: User | null;

  /** Anonymous cart identifier issued to guests before they sign in. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  sessionId: string | null;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  @Column({ type: 'varchar', length: 40, nullable: true })
  couponCode: string | null;

  /** Guest carts are swept after expiry; user carts leave this null. */
  @Column(timestampColumn({ nullable: true }))
  expiresAt: Date | null;

  @OneToMany(() => CartItem, (item) => item.cart, { cascade: true })
  items: CartItem[];
}
