import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { ProductGender } from '../../../common/enums/product.enum';
import type { Product } from '../../products/entities/product.entity';

/**
 * Self-referencing category tree, e.g.
 *   Men → Traditional → Agbada
 * which backs the SEO URL `/products/men/traditional/agbada`.
 */
@Entity('categories')
@Index('idx_categories_slug', ['slug'], { unique: true })
@Index('idx_categories_parent', ['parentId'])
@Index('idx_categories_active', ['isActive'])
export class Category extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 140, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /**
   * What the garment signifies culturally — who traditionally wears it, and
   * what it communicates. Nigerian dress carries meaning, so a category is
   * incomplete without it; the storefront renders this alongside the listings.
   */
  @Column({ type: 'text', nullable: true })
  culturalMeaning: string | null;

  /** Ethnic group or region the style originates from, e.g. `Yoruba`. */
  @Column({ type: 'varchar', length: 120, nullable: true })
  originRegion: string | null;

  /** Occasions the piece is worn to, e.g. `wedding,naming ceremony`. */
  @Column({ type: 'simple-array', nullable: true })
  occasions: string[] | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  imageUrl: string | null;

  /** Lucide icon name rendered by the client navigation. */
  @Column({ type: 'varchar', length: 60, nullable: true })
  iconName: string | null;

  @Column({ type: 'uuid', nullable: true })
  parentId: string | null;

  @ManyToOne(() => Category, (category) => category.children, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'parentId' })
  parent: Category | null;

  @OneToMany(() => Category, (category) => category.parent)
  children: Category[];

  /** Cached depth so breadcrumb rendering never needs a recursive query. */
  @Column({ type: 'int', default: 0 })
  depth: number;

  /** Full slug path from the root, e.g. `men/traditional/agbada`. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  path: string | null;

  @Column({ type: 'enum', enum: ProductGender, nullable: true })
  gender: ProductGender | null;

  @Column({ type: 'int', default: 0 })
  position: number;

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

  @OneToMany('Product', (product: Product) => product.category)
  products: Product[];
}
