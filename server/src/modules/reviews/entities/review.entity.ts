import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import { Order } from '../../orders/entities/order.entity';
import { Product } from '../../products/entities/product.entity';
import { User } from '../../users/entities/user.entity';

/** Fit feedback is the single most requested signal in fashion e-commerce. */
export enum SizeFeedback {
  RUNS_SMALL = 'runs_small',
  TRUE_TO_SIZE = 'true_to_size',
  RUNS_LARGE = 'runs_large',
}

@Entity('reviews')
@Index('idx_reviews_product', ['productId', 'createdAt'])
@Index('idx_reviews_user', ['userId'])
@Index('idx_reviews_approved', ['productId', 'isApproved'])
// One review per customer per product.
@Index('idx_reviews_unique', ['userId', 'productId'], {
  unique: true,
  where: '"deletedAt" IS NULL',
})
export class Review extends SoftDeletableEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, (product) => product.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.reviews, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  /** Links the review to the purchase that entitles the customer to write it. */
  @Column({ type: 'uuid', nullable: true })
  orderId: string | null;

  @ManyToOne(() => Order, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'orderId' })
  order: Order | null;

  @Column({ type: 'uuid', nullable: true })
  orderItemId: string | null;

  @Column({ type: 'smallint' })
  rating: number;

  @Column({ type: 'varchar', length: 160, nullable: true })
  title: string | null;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  imageUrls: string[];

  @Column({ type: 'enum', enum: SizeFeedback, nullable: true })
  sizeFeedback: SizeFeedback | null;

  /** True only when `orderId` resolves to a delivered order for this product. */
  @Column({ type: 'boolean', default: false })
  isVerifiedPurchase: boolean;

  @Column({ type: 'boolean', default: true })
  isApproved: boolean;

  @Column({ type: 'boolean', default: false })
  isFlagged: boolean;

  @Column({ type: 'int', default: 0 })
  helpfulCount: number;

  @Column({ type: 'text', nullable: true })
  designerResponse: string | null;

  @Column(timestampColumn({ nullable: true }))
  designerRespondedAt: Date | null;
}
