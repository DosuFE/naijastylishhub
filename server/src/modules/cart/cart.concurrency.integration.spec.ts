/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
import { randomUUID } from 'crypto';

import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config();

const describeWithDb = process.env.DATABASE_URL ? describe : describe.skip;

jest.setTimeout(120_000);

import {
  ProductFulfilmentType,
  ProductStatus,
} from '../../common/enums/product.enum';
import { ENTITIES } from '../../database/entities';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartCatalogService } from './services/cart-catalog.service';
import { Product } from '../products/entities/product.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { CartService } from './cart.service';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';

describeWithDb('CartService concurrency (PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const categoryId = randomUUID();
  const productId = randomUUID();
  const variantId = randomUUID();
  const userId = randomUUID();

  let dataSource: DataSource;
  let service: CartService;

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
      getJson: jest.fn().mockResolvedValue(null),
      setJson: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };

    const catalog = new CartCatalogService(
      dataSource.getRepository(Product),
      dataSource.getRepository(ProductVariant),
    );

    service = new CartService(
      dataSource.getRepository(Cart),
      dataSource.getRepository(CartItem),
      catalog,
      redis as unknown as RedisService,
      dataSource,
    );

    await dataSource.query(
      `
        INSERT INTO categories (
          id, name, slug, "isActive", depth, position, "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, true, 0, 0, NOW(), NOW())
      `,
      [categoryId, `Cart Concurrency ${suffix}`, `cart-concurrency-${suffix}`],
    );

    await dataSource.query(
      `
        INSERT INTO products (
          id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
          "totalStock", "reservedStock", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, 10000, $4, $5, $6, 20, 0, NOW(), NOW())
      `,
      [
        productId,
        `Cart Concurrent Product ${suffix}`,
        `cart-concurrent-${suffix}`,
        categoryId,
        ProductStatus.ACTIVE,
        ProductFulfilmentType.READY_TO_WEAR,
      ],
    );

    await dataSource.query(
      `
        INSERT INTO product_variants (
          id, "productId", size, color, stock, "reservedStock", "isActive",
          "createdAt", "updatedAt"
        ) VALUES ($1, $2, 'L', 'Red', 20, 0, true, NOW(), NOW())
      `,
      [variantId, productId],
    );

    await dataSource.query(
      `
        INSERT INTO users (
          id, "firstName", "lastName", email, "passwordHash", role, "isActive",
          "isEmailVerified", "createdAt", "updatedAt"
        ) VALUES ($1, 'Con', 'Current', $2, 'hash', 'customer', true, true, NOW(), NOW())
      `,
      [userId, `concurrency-${suffix}@example.com`],
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('combines concurrent guest adds into one line', async () => {
    const sessionId = randomUUID();

    await Promise.all(
      Array.from({ length: 5 }).map(() =>
        service.addItem(
          { kind: 'guest', sessionId },
          { productId, variantId, quantity: 1 },
        ),
      ),
    );

    const cart = await service.getCart({ kind: 'guest', sessionId });
    const lineCount = await dataSource.query(
      `SELECT COUNT(*)::int AS count FROM cart_items WHERE "cartId" = $1`,
      [cart.id],
    );

    expect(cart.items[0]?.quantity).toBe(5);
    expect(lineCount[0].count).toBe(1);
  });

  it('merge is idempotent when retried after guest cart removal', async () => {
    const sessionId = randomUUID();
    const mergeUserId = randomUUID();

    await dataSource.query(
      `
        INSERT INTO users (
          id, "firstName", "lastName", email, "passwordHash", role, "isActive",
          "isEmailVerified", "createdAt", "updatedAt"
        ) VALUES ($1, 'Retry', 'Merge', $2, 'hash', 'customer', true, true, NOW(), NOW())
      `,
      [mergeUserId, `retry-merge-${suffix}@example.com`],
    );

    await service.addItem(
      { kind: 'guest', sessionId },
      { productId, variantId, quantity: 2 },
    );

    const firstMerge = await service.mergeGuestIntoUser(mergeUserId, sessionId);
    const secondMerge = await service.mergeGuestIntoUser(
      mergeUserId,
      sessionId,
    );

    expect(firstMerge.cart.items[0]?.quantity).toBe(2);
    expect(secondMerge.cart.items[0]?.quantity).toBe(2);

    const duplicateLines = await dataSource.query(
      `
        SELECT "productId", "variantId", COUNT(*)::int AS count
        FROM cart_items
        WHERE "cartId" = $1
        GROUP BY "productId", "variantId"
        HAVING COUNT(*) > 1
      `,
      [firstMerge.cart.id],
    );

    expect(duplicateLines).toHaveLength(0);
  });
});
