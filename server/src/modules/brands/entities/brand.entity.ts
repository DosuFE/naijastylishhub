import { Column, Entity, Index, OneToMany } from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { DEFAULT_COUNTRY } from '../../../common/constants/nigeria.constant';
import type { Product } from '../../products/entities/product.entity';

@Entity('brands')
@Index('idx_brands_slug', ['slug'], { unique: true })
@Index('idx_brands_active', ['isActive'])
export class Brand extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 140, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  logoUrl: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  bannerUrl: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  websiteUrl: string | null;

  @Column({ type: 'varchar', length: 100, default: DEFAULT_COUNTRY })
  countryOfOrigin: string;

  @Column({ type: 'int', default: 0 })
  productCount: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'varchar', length: 160, nullable: true })
  metaTitle: string | null;

  @Column({ type: 'varchar', length: 320, nullable: true })
  metaDescription: string | null;

  @OneToMany('Product', (product: Product) => product.brand)
  products: Product[];
}
