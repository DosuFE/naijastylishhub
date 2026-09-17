import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { Product } from './product.entity';

@Entity('product_images')
@Index('idx_product_images_product', ['productId', 'position'])
export class ProductImage extends BaseEntity {
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne(() => Product, (product) => product.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'productId' })
  product: Product;

  @Column({ type: 'varchar', length: 500 })
  url: string;

  /** Storage provider handle, needed to delete or re-transform the asset. */
  @Column({ type: 'varchar', length: 255, nullable: true })
  publicId: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  altText: string | null;

  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ type: 'boolean', default: false })
  isPrimary: boolean;

  @Column({ type: 'int', nullable: true })
  width: number | null;

  @Column({ type: 'int', nullable: true })
  height: number | null;

  /** Tiny base64 LQIP so Next.js can render a blur placeholder. */
  @Column({ type: 'text', nullable: true })
  blurDataUrl: string | null;
}
