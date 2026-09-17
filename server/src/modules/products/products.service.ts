import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';

import { DesignerStatus } from '../../common/enums/designer.enum';
import { ProductStatus } from '../../common/enums/product.enum';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { toIlikeContains } from '../../common/utils/ilike.util';
import { paginate } from '../../common/utils/pagination.util';
import { Brand } from '../brands/entities/brand.entity';
import { CategoriesService } from '../categories/categories.service';
import { Designer } from '../designers/entities/designer.entity';
import {
  FeaturedProductsQueryDto,
  PRODUCT_SORT_COLUMNS,
  ProductQueryDto,
} from './dto/product-query.dto';
import { Product } from './entities/product.entity';
import { ProductListCacheService } from './product-list-cache.service';
import { ProductCard, ProductDetail } from './types/product-public.types';
import { toProductCard, toProductDetail } from './utils/to-product-public.util';

@Injectable()
export class ProductsService {
  /**
   * Loads the same image {@link toProductCard}'s pickPrimaryImage would choose:
   * primary flag first, then lowest position, then id.
   */
  private static readonly PRIMARY_IMAGE_JOIN_CONDITION = `images.id = (
    SELECT pi.id FROM product_images pi
    WHERE pi."productId" = product.id
    ORDER BY pi."isPrimary" DESC, pi.position ASC, pi.id ASC
    LIMIT 1
  )`;

  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Brand)
    private readonly brands: Repository<Brand>,
    @InjectRepository(Designer)
    private readonly designers: Repository<Designer>,
    private readonly categoriesService: CategoriesService,
    private readonly productListCache: ProductListCacheService,
  ) {}

  async list(query: ProductQueryDto): Promise<PaginatedResult<ProductCard>> {
    const versionAtStart = await this.productListCache.readVersion();
    const cached = await this.productListCache.tryGet(query, versionAtStart);

    if (cached) {
      return cached;
    }

    const result = await this.listFromDatabase(query);
    const versionAtEnd = await this.productListCache.readVersion();

    if (versionAtEnd === versionAtStart) {
      await this.productListCache.trySet(query, versionAtStart, result);
    }

    return result;
  }

  private async listFromDatabase(
    query: ProductQueryDto,
  ): Promise<PaginatedResult<ProductCard>> {
    const [categoryIds, brandId, designerId] = await Promise.all([
      query.category
        ? this.categoriesService.resolveDescendantCategoryIds(query.category)
        : Promise.resolve<string[] | null>(null),
      query.brand ? this.resolveBrandId(query.brand) : Promise.resolve(null),
      query.designer
        ? this.resolveDesignerId(query.designer)
        : Promise.resolve(null),
    ]);

    if (categoryIds && categoryIds.length === 0) {
      return paginate([], 0, query.page, query.limit);
    }

    if (query.brand && !brandId) {
      return paginate([], 0, query.page, query.limit);
    }

    if (query.designer && !designerId) {
      return paginate([], 0, query.page, query.limit);
    }

    const baseQuery = this.buildCatalogQuery({
      query,
      categoryIds,
      brandId,
      designerId,
    });

    const total = await baseQuery
      .clone()
      .select('product.id')
      .distinct(true)
      .getCount();

    const sortColumn = PRODUCT_SORT_COLUMNS[query.validatedSortBy];
    const idRows = await this.fetchDistinctProductIds(baseQuery, {
      sortColumn,
      sortOrder: query.sortOrder,
      skip: query.skip,
      limit: query.limit,
    });

    if (idRows.length === 0) {
      return paginate([], total, query.page, query.limit);
    }

    const ids = idRows.map((row) => row.id);
    const products = await this.loadCatalogProducts(ids);
    const byId = new Map(products.map((product) => [product.id, product]));
    const ordered = ids
      .map((id) => byId.get(id))
      .filter((product): product is Product => Boolean(product));

    return paginate(ordered.map(toProductCard), total, query.page, query.limit);
  }

  async listFeatured(query: FeaturedProductsQueryDto): Promise<ProductCard[]> {
    const sortColumn = 'product.createdAt';
    const idRows = await this.fetchDistinctProductIds(
      this.buildCatalogQuery({ featuredOnly: true }),
      {
        sortColumn,
        sortOrder: 'DESC',
        limit: query.limit,
      },
    );

    if (idRows.length === 0) {
      return [];
    }

    const products = await this.loadCatalogProducts(
      idRows.map((row) => row.id),
    );
    const byId = new Map(products.map((product) => [product.id, product]));

    return idRows
      .map((row) => byId.get(row.id))
      .filter((product): product is Product => Boolean(product))
      .map(toProductCard);
  }

  async findBySlug(slug: string): Promise<ProductDetail> {
    const product = await this.createVisibleCatalogQueryBuilder({
      loadRelations: true,
    })
      .leftJoinAndSelect('product.variants', 'variants')
      .andWhere('product.slug = :slug', { slug })
      .orderBy('images.position', 'ASC')
      .addOrderBy('variants.size', 'ASC')
      .getOne();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return toProductDetail(product);
  }

  /**
   * Public catalog visibility is enforced here for list, featured, slug lookup,
   * and relation reload paths.
   */
  private createVisibleCatalogQueryBuilder(
    options: {
      loadRelations?: boolean;
    } = {},
  ): SelectQueryBuilder<Product> {
    const qb = this.products.createQueryBuilder('product');
    const categoryJoin = options.loadRelations
      ? 'innerJoinAndSelect'
      : 'innerJoin';

    qb[categoryJoin](
      'product.category',
      'category',
      'category.isActive = :categoryActive',
      { categoryActive: true },
    );

    if (options.loadRelations) {
      qb.leftJoinAndSelect('product.brand', 'brand')
        .leftJoinAndSelect('product.designer', 'designer')
        .leftJoinAndSelect('product.images', 'images');
    } else {
      qb.leftJoin('product.designer', 'designer');
    }

    qb.where('product.status = :status', {
      status: ProductStatus.ACTIVE,
    }).andWhere(
      '(product.designerId IS NULL OR designer.status = :designerStatus)',
      { designerStatus: DesignerStatus.APPROVED },
    );

    return qb;
  }

  private buildCatalogQuery(options: {
    query?: ProductQueryDto;
    categoryIds?: string[] | null;
    brandId?: string | null;
    designerId?: string | null;
    featuredOnly?: boolean;
  }): SelectQueryBuilder<Product> {
    const qb = this.createVisibleCatalogQueryBuilder();

    if (options.featuredOnly) {
      qb.andWhere('product.isFeatured = :isFeatured', { isFeatured: true });
    }

    const query = options.query;

    if (!query) {
      return qb;
    }

    if (options.categoryIds?.length) {
      qb.andWhere('product.categoryId IN (:...categoryIds)', {
        categoryIds: options.categoryIds,
      });
    }

    if (options.brandId) {
      qb.andWhere('product.brandId = :brandId', { brandId: options.brandId });
    }

    if (options.designerId) {
      qb.andWhere('product.designerId = :designerId', {
        designerId: options.designerId,
      });
    }

    if (query.gender) {
      qb.andWhere('product.gender = :gender', { gender: query.gender });
    }

    if (query.style) {
      qb.andWhere('product.style = :style', { style: query.style });
    }

    if (query.size) {
      qb.andWhere(':size = ANY(product.availableSizes)', { size: query.size });
    }

    if (query.color) {
      qb.andWhere(':color = ANY(product.availableColors)', {
        color: query.color,
      });
    }

    if (query.minPrice !== undefined) {
      qb.andWhere(
        'COALESCE(product.discountPrice, product.basePrice) >= :minPrice',
        { minPrice: query.minPrice },
      );
    }

    if (query.maxPrice !== undefined) {
      qb.andWhere(
        'COALESCE(product.discountPrice, product.basePrice) <= :maxPrice',
        { maxPrice: query.maxPrice },
      );
    }

    if (query.minRating !== undefined) {
      qb.andWhere('product.ratingAverage >= :minRating', {
        minRating: query.minRating,
      });
    }

    if (query.inStockOnly) {
      qb.andWhere('(product.totalStock - product.reservedStock) > 0');
    }

    if (query.q?.trim()) {
      const pattern = toIlikeContains(query.q);
      qb.andWhere(
        '(product.name ILIKE :pattern OR product.shortDescription ILIKE :pattern OR product.description ILIKE :pattern)',
        { pattern },
      );
    }

    return qb;
  }

  /**
   * PostgreSQL requires ORDER BY expressions to appear in the SELECT list when
   * DISTINCT is used (SQLSTATE 42P10). Include the sort column, then reload
   * full rows via {@link loadCatalogProducts} to preserve relation ordering.
   */
  private fetchDistinctProductIds(
    baseQuery: SelectQueryBuilder<Product>,
    options: {
      sortColumn: string;
      sortOrder: 'ASC' | 'DESC';
      skip?: number;
      limit?: number;
    },
  ): Promise<{ id: string }[]> {
    const qb = baseQuery
      .clone()
      .select('product.id', 'id')
      .addSelect(options.sortColumn, 'sortValue')
      .distinct(true)
      .orderBy(options.sortColumn, options.sortOrder)
      .addOrderBy('product.id', options.sortOrder);

    if (options.skip !== undefined) {
      qb.offset(options.skip);
    }

    if (options.limit !== undefined) {
      qb.limit(options.limit);
    }

    return qb.getRawMany<{ id: string }>();
  }

  private async loadCatalogProducts(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) {
      return [];
    }

    const products = await this.products
      .createQueryBuilder('product')
      .innerJoinAndSelect(
        'product.category',
        'category',
        'category.isActive = :categoryActive',
        { categoryActive: true },
      )
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('product.designer', 'designer')
      .leftJoinAndSelect(
        'product.images',
        'images',
        ProductsService.PRIMARY_IMAGE_JOIN_CONDITION,
      )
      .where('product.status = :status', { status: ProductStatus.ACTIVE })
      .andWhere(
        '(product.designerId IS NULL OR designer.status = :designerStatus)',
        { designerStatus: DesignerStatus.APPROVED },
      )
      .andWhere('product.id IN (:...ids)', { ids })
      .select([
        'product.id',
        'product.name',
        'product.slug',
        'product.shortDescription',
        'product.basePrice',
        'product.discountPrice',
        'product.currency',
        'product.gender',
        'product.style',
        'product.fulfilmentType',
        'product.deliveryFee',
        'product.locationState',
        'product.isFeatured',
        'product.ratingAverage',
        'product.ratingCount',
        'product.soldCount',
        'product.watcherCount',
        'product.totalStock',
        'product.reservedStock',
        'product.availableSizes',
        'product.availableColors',
        'product.createdAt',
        'category.id',
        'category.name',
        'category.slug',
        'category.path',
        'brand.id',
        'brand.name',
        'brand.slug',
        'brand.logoUrl',
        'designer.id',
        'designer.storeName',
        'designer.slug',
        'designer.logoUrl',
        'designer.state',
        'images.id',
        'images.url',
        'images.altText',
        'images.blurDataUrl',
        'images.isPrimary',
        'images.position',
      ])
      .getMany();

    const byId = new Map(products.map((product) => [product.id, product]));

    return ids
      .map((id) => byId.get(id))
      .filter((product): product is Product => Boolean(product));
  }

  private async resolveBrandId(slug: string): Promise<string | null> {
    const brand = await this.brands.findOne({
      where: { slug, isActive: true },
      select: { id: true },
    });

    return brand?.id ?? null;
  }

  private async resolveDesignerId(slug: string): Promise<string | null> {
    const designer = await this.designers.findOne({
      where: { slug, status: DesignerStatus.APPROVED },
      select: { id: true },
    });

    return designer?.id ?? null;
  }
}
