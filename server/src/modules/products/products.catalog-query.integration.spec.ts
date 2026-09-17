import { randomUUID } from 'crypto';

import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config();

const describeWithDb = process.env.DATABASE_URL ? describe : describe.skip;

jest.setTimeout(120_000);

import { ProductStatus } from '../../common/enums/product.enum';
import { ENTITIES } from '../../database/entities';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { Brand } from '../brands/entities/brand.entity';
import { CategoriesService } from '../categories/categories.service';
import { Category } from '../categories/entities/category.entity';
import { Designer } from '../designers/entities/designer.entity';
import { ProductQueryDto } from './dto/product-query.dto';
import { Product } from './entities/product.entity';
import { ProductListCacheService } from './product-list-cache.service';
import { ProductsService } from './products.service';

describeWithDb(
  'ProductsService catalog query (PostgreSQL DISTINCT + ORDER BY)',
  () => {
    const suffix = randomUUID().slice(0, 8);
    const categorySlug = `products-query-${suffix}`;
    const categoryId = randomUUID();
    const productIds = {
      oldest: randomUUID(),
      middle: randomUUID(),
      newest: randomUUID(),
      featured: randomUUID(),
    };

    let dataSource: DataSource;
    let service: ProductsService;

    beforeAll(async () => {
      dataSource = new DataSource({
        type: 'postgres',
        url: process.env.DATABASE_URL,
        ssl:
          process.env.DATABASE_SSL === 'true'
            ? { rejectUnauthorized: false }
            : false,
        entities: ENTITIES,
        synchronize: false,
        extra: {
          connectionTimeoutMillis: 30_000,
        },
      });

      await dataSource.initialize();

      const redis = {
        get: jest.fn().mockResolvedValue(null),
        set: jest.fn().mockResolvedValue(undefined),
        getJson: jest.fn().mockResolvedValue(null),
        setJson: jest.fn().mockResolvedValue(undefined),
        delete: jest.fn().mockResolvedValue(undefined),
      };

      const categoriesService = new CategoriesService(
        dataSource.getRepository(Category),
        redis as unknown as RedisService,
      );

      service = new ProductsService(
        dataSource.getRepository(Product),
        dataSource.getRepository(Brand),
        dataSource.getRepository(Designer),
        categoriesService,
        {
          readVersion: jest.fn().mockResolvedValue(0),
          tryGet: jest.fn().mockResolvedValue(null),
          trySet: jest.fn().mockResolvedValue(undefined),
          invalidate: jest.fn().mockResolvedValue(undefined),
        } as unknown as ProductListCacheService,
      );

      await seedProducts();
    });

    afterAll(async () => {
      if (dataSource?.isInitialized) {
        await dataSource.destroy();
      }
    });

    async function seedProducts() {
      await dataSource.query(
        `
        INSERT INTO categories (
          id, name, slug, path, "isActive", depth, position, "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, $3, true, 0, 0, NOW(), NOW())
      `,
        [categoryId, `Products Query ${suffix}`, categorySlug],
      );

      const rows = [
        {
          id: productIds.oldest,
          slug: `products-oldest-${suffix}`,
          createdAt: '2024-01-01T00:00:00.000Z',
          soldCount: 1,
          isFeatured: false,
        },
        {
          id: productIds.middle,
          slug: `products-middle-${suffix}`,
          createdAt: '2024-06-01T00:00:00.000Z',
          soldCount: 50,
          isFeatured: false,
        },
        {
          id: productIds.newest,
          slug: `products-newest-${suffix}`,
          createdAt: '2025-01-01T00:00:00.000Z',
          soldCount: 10,
          isFeatured: false,
        },
        {
          id: productIds.featured,
          slug: `products-featured-${suffix}`,
          createdAt: '2023-01-01T00:00:00.000Z',
          soldCount: 99,
          isFeatured: true,
        },
      ];

      for (const row of rows) {
        await dataSource.query(
          `
          INSERT INTO products (
            id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
            "totalStock", "reservedStock", "soldCount", "isFeatured",
            "createdAt", "updatedAt"
          ) VALUES (
            $1, $2, $3, 10000, $4, $5, 'ready_to_wear',
            5, 0, $6, $7, $8, $8
          )
        `,
          [
            row.id,
            row.slug,
            row.slug,
            categoryId,
            ProductStatus.ACTIVE,
            row.soldCount,
            row.isFeatured,
            row.createdAt,
          ],
        );
      }
    }

    function listQuery(
      input: Partial<ProductQueryDto> & Pick<ProductQueryDto, 'page' | 'limit'>,
    ): ProductQueryDto {
      return Object.assign(new ProductQueryDto(), {
        category: categorySlug,
        ...input,
      });
    }

    it('lists products sorted by createdAt DESC without PostgreSQL 42P10', async () => {
      const result = await service.list(
        listQuery({
          page: 1,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        }),
      );

      const ids = result.items.map((item) => item.id);
      const seededIds = new Set(Object.values(productIds) as string[]);
      const scoped = ids.filter((id) => seededIds.has(id));

      expect(scoped).toEqual([
        productIds.newest,
        productIds.middle,
        productIds.oldest,
        productIds.featured,
      ]);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('lists products sorted by createdAt ASC', async () => {
      const result = await service.list(
        listQuery({
          page: 1,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'ASC',
        }),
      );

      const ids = result.items.map((item) => item.id);
      const seededIds = new Set(Object.values(productIds) as string[]);
      const scoped = ids.filter((id) => seededIds.has(id));

      expect(scoped).toEqual([
        productIds.featured,
        productIds.oldest,
        productIds.middle,
        productIds.newest,
      ]);
    });

    it('lists products sorted by soldCount DESC', async () => {
      const result = await service.list(
        listQuery({
          page: 1,
          limit: 10,
          sortBy: 'soldCount',
          sortOrder: 'DESC',
        }),
      );

      const ids = result.items.map((item) => item.id);
      const seededIds = new Set(Object.values(productIds) as string[]);
      const scoped = ids.filter((id) => seededIds.has(id));

      expect(scoped[0]).toBe(productIds.featured);
      expect(scoped[1]).toBe(productIds.middle);
    });

    it('lists products sorted by soldCount ASC', async () => {
      const result = await service.list(
        listQuery({
          page: 1,
          limit: 10,
          sortBy: 'soldCount',
          sortOrder: 'ASC',
        }),
      );

      const ids = result.items.map((item) => item.id);
      const seededIds = new Set(Object.values(productIds) as string[]);
      const scoped = ids.filter((id) => seededIds.has(id));

      expect(scoped[0]).toBe(productIds.oldest);
    });

    it('paginates sorted product ids without duplicates', async () => {
      const pageOne = await service.list(
        listQuery({
          page: 1,
          limit: 2,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        }),
      );

      const pageTwo = await service.list(
        listQuery({
          page: 2,
          limit: 2,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        }),
      );

      const combined = [...pageOne.items, ...pageTwo.items].map(
        (item) => item.id,
      );
      expect(new Set(combined).size).toBe(combined.length);
      expect(pageOne.meta.totalItems).toBe(4);
    });

    it('lists featured products sorted by createdAt DESC', async () => {
      const featured = await service.listFeatured({ limit: 24 });

      expect(featured.some((item) => item.id === productIds.featured)).toBe(
        true,
      );
      expect(new Set(featured.map((item) => item.id)).size).toBe(
        featured.length,
      );
    });
  },
);
