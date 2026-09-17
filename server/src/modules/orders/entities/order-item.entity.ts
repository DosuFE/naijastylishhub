import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn } from '../../../common/database/columns';
import { ItemCustomization } from '../../../common/interfaces/customization.interface';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import { Order } from './order.entity';

/**
 * Line items denormalise the product they were bought from. A product can be
 * renamed, repriced or archived; the invoice must still show what the
 * customer actually paid for.
 */
@Entity('order_items')
@Index('idx_order_items_order', ['orderId'])
@Index('idx_order_items_product', ['productId'])
@Index('idx_order_items_designer', ['designerId'])
export class OrderItem extends BaseEntity {
  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne(() => Product, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'productId' })
  product: Product | null;

  @Column({ type: 'uuid', nullable: true })
  variantId: string | null;

  @ManyToOne(() => ProductVariant, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'variantId' })
  variant: ProductVariant | null;

  /** Denormalised for payout attribution when the marketplace goes live. */
  @Column({ type: 'uuid', nullable: true })
  designerId: string | null;

  // ---------- Snapshots ----------

  @Column({ type: 'varchar', length: 200 })
  productName: string;

  @Column({ type: 'varchar', length: 240, nullable: true })
  productSlug: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  productImageUrl: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sku: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  variantSize: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  variantColor: string | null;

  // ---------- Money ----------

  @Column(moneyColumn())
  unitPrice: number;

  @Column({ type: 'int' })
  quantity: number;

  @Column(moneyColumn({ default: 0 }))
  discountAmount: number;

  @Column(moneyColumn())
  lineTotal: number;

  @Column({ type: 'jsonb', nullable: true })
  customization: ItemCustomization | null;

  /** Gates the "leave a review" prompt to one review per purchased line. */
  @Column({ type: 'boolean', default: false })
  isReviewed: boolean;
}
