import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn } from '../../../common/database/columns';
import { Product } from '../../products/entities/product.entity';
import { User } from '../../users/entities/user.entity';

@Entity('wishlist_items')
@Index('idx_wishlist_user', ['userId', 'createdAt'])
@Index('idx_wishlist_unique', ['userId', 'productId'], { unique: true })
export class WishlistItem extends BaseEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.wishlistItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: Product;

  /** Price at save time, so a price-drop alert has something to compare to. */
  @Column(moneyColumn({ nullable: true }))
  priceWhenAdded: number | null;

  @Column({ type: 'boolean', default: false })
  notifyOnPriceDrop: boolean;

  @Column({ type: 'boolean', default: false })
  notifyOnRestock: boolean;
}
