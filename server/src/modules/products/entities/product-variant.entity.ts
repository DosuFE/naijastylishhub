import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn } from '../../../common/database/columns';
import { Product } from './product.entity';

/**
 * The purchasable unit. Stock lives here, never on `Product`, so a size that
 * sells out does not take the whole listing down.
 */
@Entity('product_variants')
@Index('idx_variants_product', ['productId'])
@Index('idx_variants_sku', ['sku'], {
  unique: true,
  where: '"sku" IS NOT NULL',
})
@Index('idx_variants_combination', ['productId', 'size', 'color'], {
  unique: true,
})
export class ProductVariant extends BaseEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'varchar', length: 60, nullable: true })
  sku: string | null;

  /** Free text rather than an enum: NG tailoring mixes S/M/L, UK and EU sizes. */
  @Column({ type: 'varchar', length: 40, default: 'ONE_SIZE' })
  size: string;

  @Column({ type: 'varchar', length: 60, default: 'DEFAULT' })
  color: string;

  @Column({ type: 'varchar', length: 9, nullable: true })
  colorHex: string | null;

  /** Overrides the product price when set (e.g. 4XL costs more fabric). */
  @Column(moneyColumn({ nullable: true }))
  price: number | null;

  @Column({ type: 'int', default: 0 })
  stock: number;

  /**
   * Held for orders awaiting payment. Availability is `stock - reservedStock`,
   * which is what prevents overselling during a traffic spike.
   */
  @Column({ type: 'int', default: 0 })
  reservedStock: number;

  @Column({ type: 'int', default: 5 })
  lowStockThreshold: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ type: 'int', nullable: true })
  weightGrams: number | null;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  get availableStock(): number {
    return Math.max(this.stock - this.reservedStock, 0);
  }

  get isLowStock(): boolean {
    return (
      this.availableStock > 0 && this.availableStock <= this.lowStockThreshold
    );
  }
}
