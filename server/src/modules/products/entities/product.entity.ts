import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { moneyColumn, timestampColumn } from '../../../common/database/columns';
import { Currency } from '../../../common/enums/payment.enum';
import {
  FashionStyle,
  ProductFulfilmentType,
  ProductGender,
  ProductStatus,
} from '../../../common/enums/product.enum';
import { Brand } from '../../brands/entities/brand.entity';
import { Category } from '../../categories/entities/category.entity';
import { Designer } from '../../designers/entities/designer.entity';
import type { Review } from '../../reviews/entities/review.entity';
import { User } from '../../users/entities/user.entity';
import { ProductImage } from './product-image.entity';
import { ProductVariant } from './product-variant.entity';

@Entity('products')
@Index('idx_products_slug', ['slug'], { unique: true })
@Index('idx_products_category', ['categoryId'])
@Index('idx_products_brand', ['brandId'])
@Index('idx_products_designer', ['designerId'])
@Index('idx_products_seller', ['sellerId', 'status'])
@Index('idx_products_status', ['status'])
// The catalog listing query is always "active products in a category, newest
// first", so these composites cover the hot paths without a sort step.
@Index('idx_products_status_category', ['status', 'categoryId', 'createdAt'])
@Index('idx_products_status_featured', ['status', 'isFeatured'])
@Index('idx_products_status_gender_style', ['status', 'gender', 'style'])
@Index('idx_products_price', ['basePrice'])
export class Product extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 240, unique: true })
  slug: string;

  @Column({ type: 'varchar', length: 60, nullable: true, unique: true })
  sku: string | null;

  @Column({ type: 'varchar', length: 320, nullable: true })
  shortDescription: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  // ---------- Pricing ----------

  @Column(moneyColumn())
  basePrice: number;

  /** When set and lower than `basePrice`, this is the effective sale price. */
  @Column(moneyColumn({ nullable: true }))
  discountPrice: number | null;

  @Column({ type: 'enum', enum: Currency, default: Currency.NGN })
  currency: Currency;

  // ---------- Classification ----------

  @Column({ type: 'enum', enum: ProductStatus, default: ProductStatus.DRAFT })
  status: ProductStatus;

  @Column({ type: 'enum', enum: ProductGender, default: ProductGender.UNISEX })
  gender: ProductGender;

  @Column({ type: 'enum', enum: FashionStyle, nullable: true })
  style: FashionStyle | null;

  @Column({
    type: 'enum',
    enum: ProductFulfilmentType,
    default: ProductFulfilmentType.READY_TO_WEAR,
  })
  fulfilmentType: ProductFulfilmentType;

  @Column({ type: 'uuid' })
  categoryId: string;

  @ManyToOne(() => Category, (category) => category.products, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'categoryId' })
  category: Category;

  @Column({ type: 'uuid', nullable: true })
  brandId: string | null;

  @ManyToOne(() => Brand, (brand) => brand.products, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'brandId' })
  brand: Brand | null;

  /**
   * The designer storefront selling this piece. Nullable only so seed and
   * platform-owned listings can exist; every merchant listing carries one.
   */
  @Column({ type: 'uuid', nullable: true })
  designerId: string | null;

  @ManyToOne(() => Designer, (designer) => designer.products, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'designerId' })
  designer: Designer | null;

  /** The user account that operates the storefront, denormalised for auth. */
  @Column({ type: 'uuid', nullable: true })
  sellerId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'sellerId' })
  seller: User | null;

  // ---------- Listing terms ----------

  /** Flat delivery charge for this listing. Zero means the seller absorbs it. */
  @Column(moneyColumn({ default: 0 }))
  deliveryFee: number;

  /** Where the item ships from, shown on the card so buyers can judge timing. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  locationState: string | null;

  /** Wishlist adds, shown as social proof on the listing card. */
  @Column({ type: 'int', default: 0 })
  watcherCount: number;

  // ---------- Fashion attributes ----------

  @Column({ type: 'varchar', length: 120, nullable: true })
  material: string | null;

  @Column({ type: 'text', nullable: true })
  careInstructions: string | null;

  /**
   * Denormalised facets rolled up from `variants`, so filter chips render
   * without joining the variant table on every listing request.
   */
  @Column({ type: 'text', array: true, default: () => "'{}'" })
  availableSizes: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  availableColors: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  tags: string[];

  // ---------- Inventory rollup ----------

  /** Sum of variant stock. Kept in sync inside the checkout transaction. */
  @Column({ type: 'int', default: 0 })
  totalStock: number;

  @Column({ type: 'int', default: 0 })
  reservedStock: number;

  @Column({ type: 'int', default: 5 })
  lowStockThreshold: number;

  @Column({ type: 'int', nullable: true })
  weightGrams: number | null;

  // ---------- Merchandising ----------

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'boolean', default: false })
  isCustomizable: boolean;

  /** Made-to-measure pieces need the customer's measurements at checkout. */
  @Column({ type: 'boolean', default: false })
  requiresMeasurements: boolean;

  @Column({ type: 'int', default: 0 })
  productionDays: number;

  // ---------- Social proof / analytics ----------

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0 })
  ratingAverage: string;

  @Column({ type: 'int', default: 0 })
  ratingCount: number;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @Column({ type: 'int', default: 0 })
  soldCount: number;

  // ---------- SEO ----------

  @Column({ type: 'varchar', length: 160, nullable: true })
  metaTitle: string | null;

  @Column({ type: 'varchar', length: 320, nullable: true })
  metaDescription: string | null;

  @Column(timestampColumn({ nullable: true }))
  publishedAt: Date | null;

  // ---------- Relations ----------

  @OneToMany(() => ProductImage, (image) => image.product, { cascade: true })
  images: ProductImage[];

  @OneToMany(() => ProductVariant, (variant) => variant.product, {
    cascade: true,
  })
  variants: ProductVariant[];

  @OneToMany('Review', (review: Review) => review.product)
  reviews: Review[];

  get effectivePrice(): number {
    return this.discountPrice !== null && this.discountPrice < this.basePrice
      ? this.discountPrice
      : this.basePrice;
  }

  get availableStock(): number {
    return Math.max(this.totalStock - this.reservedStock, 0);
  }
}
