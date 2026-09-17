import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { moneyColumn } from '../../../common/database/columns';
import { ItemCustomization } from '../../../common/interfaces/customization.interface';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import { Cart } from './cart.entity';

@Entity('cart_items')
@Index('idx_cart_items_cart', ['cartId'])
// One row per (cart, product, variant): adding the same variant again bumps
// the quantity instead of creating a duplicate line.
@Index('idx_cart_items_unique', ['cartId', 'productId', 'variantId'], {
  unique: true,
})
export class CartItem extends BaseEntity {
  @Column({ type: 'uuid' })
  cartId: string;

  @ManyToOne(() => Cart, (cart) => cart.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cartId' })
  cart: Cart;

  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'uuid', nullable: true })
  variantId: string | null;

  @ManyToOne(() => ProductVariant, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'variantId' })
  variant: ProductVariant | null;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  /**
   * Price when the item was added. Compared against the live product price at
   * checkout so the customer is told if it moved, rather than being surprised.
   */
  @Column(moneyColumn())
  unitPrice: number;

  @Column({ type: 'jsonb', nullable: true })
  customization: ItemCustomization | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;

  get lineTotal(): number {
    return Number((this.unitPrice * this.quantity).toFixed(2));
  }
}
