/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/require-await, @typescript-eslint/no-unsafe-return */
import { randomUUID } from 'crypto';

import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config();

const describeWithDb = process.env.DATABASE_URL ? describe : describe.skip;

jest.setTimeout(120_000);

import { CacheKeys } from '../../common/constants/cache-keys.constant';
import { Currency } from '../../common/enums/payment.enum';
import {
  ProductFulfilmentType,
  ProductStatus,
} from '../../common/enums/product.enum';
import { ENTITIES } from '../../database/entities';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { InsufficientStockException } from '../inventory/exceptions/inventory.exceptions';
import { CartItemNotFoundException } from './exceptions/cart.exceptions';
import { Product } from '../products/entities/product.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { CartCatalogService } from './services/cart-catalog.service';
import { CartService } from './cart.service';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';

describeWithDb('CartService integration (PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const categoryId = randomUUID();
  const productId = randomUUID();
  const variantId = randomUUID();
  const madeToOrderProductId = randomUUID();
  const madeToOrderVariantId = randomUUID();
  const userAId = randomUUID();
  const userBId = randomUUID();
  const guestSessionId = randomUUID();
  const otherGuestSessionId = randomUUID();

  let dataSource: DataSource;
  let service: CartService;
  let redis: Pick<RedisService, 'getJson' | 'setJson' | 'delete'>;
  let redisStore: Map<string, string>;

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

    redisStore = new Map<string, string>();
    redis = {
      getJson: jest.fn(async (key: string) => {
        const raw = redisStore.get(key);

        return raw ? JSON.parse(raw) : null;
      }),
      setJson: jest.fn(async (key: string, value: unknown) => {
        redisStore.set(key, JSON.stringify(value));
      }),
      delete: jest.fn(async (...keys: string[]) => {
        for (const key of keys) {
          redisStore.delete(key);
        }
      }),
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

    await seedCatalog();
    await seedUsers();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  beforeEach(() => {
    redisStore.clear();
    jest.clearAllMocks();
  });

  async function seedCatalog() {
    await dataSource.query(
      `
        INSERT INTO categories (
          id, name, slug, "isActive", depth, position, "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, true, 0, 0, NOW(), NOW())
      `,
      [categoryId, `Cart Test ${suffix}`, `cart-test-${suffix}`],
    );

    await dataSource.query(
      `
        INSERT INTO products (
          id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
          "totalStock", "reservedStock", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, 10000, $4, $5, $6, 5, 0, NOW(), NOW())
      `,
      [
        productId,
        `Cart Product ${suffix}`,
        `cart-product-${suffix}`,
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
        ) VALUES ($1, $2, 'M', 'Blue', 5, 0, true, NOW(), NOW())
      `,
      [variantId, productId],
    );

    await dataSource.query(
      `
        INSERT INTO products (
          id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
          "requiresMeasurements", "isCustomizable", "productionDays",
          "totalStock", "reservedStock", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, 25000, $4, $5, $6, true, true, 7, 0, 0, NOW(), NOW())
      `,
      [
        madeToOrderProductId,
        `Cart MTO ${suffix}`,
        `cart-mto-${suffix}`,
        categoryId,
        ProductStatus.ACTIVE,
        ProductFulfilmentType.MADE_TO_ORDER,
      ],
    );

    await dataSource.query(
      `
        INSERT INTO product_variants (
          id, "productId", size, color, stock, "reservedStock", "isActive",
          "createdAt", "updatedAt"
        ) VALUES ($1, $2, 'CUSTOM', 'Gold', 0, 0, true, NOW(), NOW())
      `,
      [madeToOrderVariantId, madeToOrderProductId],
    );
  }

  async function seedUsers() {
    await dataSource.query(
      `
        INSERT INTO users (
          id, "firstName", "lastName", email, "passwordHash", role, "isActive",
          "isEmailVerified", "createdAt", "updatedAt"
        ) VALUES
          ($1, 'Ada', 'One', $3, 'hash', 'customer', true, true, NOW(), NOW()),
          ($2, 'Bea', 'Two', $4, 'hash', 'customer', true, true, NOW(), NOW())
      `,
      [
        userAId,
        userBId,
        `ada-${suffix}@example.com`,
        `bea-${suffix}@example.com`,
      ],
    );
  }

  it('creates and reads a guest cart', async () => {
    const cart = await service.addItem(
      { kind: 'guest', sessionId: guestSessionId },
      { productId, variantId, quantity: 1 },
    );

    expect(cart.isGuest).toBe(true);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]?.unitPrice).toBe(10000);

    const fetched = await service.getCart({
      kind: 'guest',
      sessionId: guestSessionId,
    });

    expect(fetched.items).toHaveLength(1);
  });

  it('rejects insufficient ready-to-wear stock without reserving inventory', async () => {
    await expect(
      service.addItem(
        { kind: 'guest', sessionId: guestSessionId },
        { productId, variantId, quantity: 6 },
      ),
    ).rejects.toBeInstanceOf(InsufficientStockException);

    const variant = await dataSource.query(
      `SELECT "reservedStock" FROM product_variants WHERE id = $1`,
      [variantId],
    );

    expect(Number(variant[0].reservedStock)).toBe(0);
  });

  it('allows made-to-order adds without stock reservation', async () => {
    const sessionId = randomUUID();

    const cart = await service.addItem(
      { kind: 'guest', sessionId },
      {
        productId: madeToOrderProductId,
        variantId: madeToOrderVariantId,
        quantity: 1,
        customization: {
          measurements: { chest: 40 },
        },
      },
    );

    expect(cart.items[0]?.inStock).toBe(true);
    expect(cart.items[0]?.availableStock).toBeNull();
  });

  it('isolates authenticated user carts', async () => {
    await service.addItem(
      { kind: 'user', userId: userAId },
      { productId, variantId, quantity: 1 },
    );

    const userBCart = await service.getCart({ kind: 'user', userId: userBId });

    expect(userBCart.items).toHaveLength(0);
  });

  it('merges guest items into the authenticated cart', async () => {
    const mergeGuestSession = randomUUID();
    const mergeUserId = randomUUID();

    await dataSource.query(
      `
        INSERT INTO users (
          id, "firstName", "lastName", email, "passwordHash", role, "isActive",
          "isEmailVerified", "createdAt", "updatedAt"
        ) VALUES ($1, 'Merge', 'User', $2, 'hash', 'customer', true, true, NOW(), NOW())
      `,
      [mergeUserId, `merge-${suffix}@example.com`],
    );

    await service.addItem(
      { kind: 'guest', sessionId: mergeGuestSession },
      { productId, variantId, quantity: 2 },
    );

    await service.addItem(
      { kind: 'user', userId: mergeUserId },
      { productId, variantId, quantity: 1 },
    );

    const merged = await service.mergeGuestIntoUser(
      mergeUserId,
      mergeGuestSession,
    );

    expect(merged.cart.isGuest).toBe(false);
    expect(merged.cart.items[0]?.quantity).toBe(3);
    expect(merged.sessionRotated).toBe(true);

    const guestRow = await dataSource.query(
      `SELECT id FROM carts WHERE "sessionId" = $1`,
      [mergeGuestSession],
    );

    expect(guestRow).toHaveLength(0);
  });

  it('uses Redis as a rendered cache keyed separately for guest and user', async () => {
    await service.addItem(
      { kind: 'guest', sessionId: otherGuestSessionId },
      { productId, variantId, quantity: 1 },
    );

    expect(redisStore.has(CacheKeys.cartSession(otherGuestSessionId))).toBe(
      true,
    );

    await service.addItem(
      { kind: 'user', userId: userBId },
      { productId, variantId, quantity: 1 },
    );

    expect(redisStore.has(CacheKeys.cart(userBId))).toBe(true);
    expect(redisStore.has(CacheKeys.cartSession(otherGuestSessionId))).toBe(
      true,
    );
  });

  it('invalidates Redis cache on mutation', async () => {
    const sessionId = randomUUID();

    await service.addItem(
      { kind: 'guest', sessionId },
      { productId, variantId, quantity: 1 },
    );

    expect(redis.delete).toHaveBeenCalled();
  });

  it('detects priceChanged without overwriting stored unit price', async () => {
    const sessionId = randomUUID();

    const cart = await service.addItem(
      { kind: 'guest', sessionId },
      { productId, variantId, quantity: 1 },
    );

    expect(cart.items[0]?.priceChanged).toBe(false);

    await dataSource.query(
      `UPDATE products SET "discountPrice" = 8000, "updatedAt" = NOW() WHERE id = $1`,
      [productId],
    );

    redisStore.delete(CacheKeys.cartSession(sessionId));

    const refreshed = await service.getCart({ kind: 'guest', sessionId });

    expect(refreshed.items[0]?.unitPrice).toBe(10000);
    expect(refreshed.items[0]?.currentUnitPrice).toBe(8000);
    expect(refreshed.items[0]?.priceChanged).toBe(true);
  });

  describe('updateItem (PostgreSQL quantity updates)', () => {
    it('increases quantity for an authenticated user cart', async () => {
      const created = await service.addItem(
        { kind: 'user', userId: userAId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      const updated = await service.updateItem(
        { kind: 'user', userId: userAId },
        itemId,
        { quantity: 2 },
      );

      expect(updated.items[0]?.quantity).toBe(2);
    });

    it('decreases quantity for an authenticated user cart', async () => {
      const created = await service.addItem(
        { kind: 'user', userId: userAId },
        { productId, variantId, quantity: 3 },
      );

      const itemId = created.items[0].id;

      const updated = await service.updateItem(
        { kind: 'user', userId: userAId },
        itemId,
        { quantity: 1 },
      );

      expect(updated.items[0]?.quantity).toBe(1);
    });

    it('updates quantity for a guest cart without PostgreSQL FOR UPDATE join errors', async () => {
      const sessionId = randomUUID();

      const created = await service.addItem(
        { kind: 'guest', sessionId },
        { productId, variantId, quantity: 2 },
      );

      const itemId = created.items[0].id;

      const increased = await service.updateItem(
        { kind: 'guest', sessionId },
        itemId,
        { quantity: 3 },
      );

      expect(increased.items[0]?.quantity).toBe(3);

      const decreased = await service.updateItem(
        { kind: 'guest', sessionId },
        itemId,
        { quantity: 1 },
      );

      expect(decreased.items[0]?.quantity).toBe(1);
    });

    it('rejects updates to items outside the caller cart', async () => {
      const created = await service.addItem(
        { kind: 'user', userId: userAId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      await expect(
        service.updateItem({ kind: 'user', userId: userBId }, itemId, {
          quantity: 2,
        }),
      ).rejects.toBeInstanceOf(CartItemNotFoundException);
    });

    it('rejects updates for a nonexistent cart item', async () => {
      await service.addItem(
        { kind: 'user', userId: userAId },
        { productId, variantId, quantity: 1 },
      );

      await expect(
        service.updateItem({ kind: 'user', userId: userAId }, randomUUID(), {
          quantity: 2,
        }),
      ).rejects.toBeInstanceOf(CartItemNotFoundException);
    });

    it('rejects quantities above available stock', async () => {
      const sessionId = randomUUID();

      const created = await service.addItem(
        { kind: 'guest', sessionId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      await expect(
        service.updateItem({ kind: 'guest', sessionId }, itemId, {
          quantity: 6,
        }),
      ).rejects.toBeInstanceOf(InsufficientStockException);

      const persisted = await service.getCart({ kind: 'guest', sessionId });

      expect(persisted.items[0]?.quantity).toBe(1);
    });

    it('updates variant-backed cart lines', async () => {
      const sessionId = randomUUID();

      const created = await service.addItem(
        { kind: 'guest', sessionId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      const updated = await service.updateItem(
        { kind: 'guest', sessionId },
        itemId,
        { quantity: 2 },
      );

      expect(updated.items[0]?.variantId).toBe(variantId);
      expect(updated.items[0]?.quantity).toBe(2);
    });

    it('does not invalidate Redis cache when the transaction fails', async () => {
      const sessionId = randomUUID();

      const created = await service.addItem(
        { kind: 'guest', sessionId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      jest.clearAllMocks();

      await expect(
        service.updateItem({ kind: 'guest', sessionId }, itemId, {
          quantity: 99,
        }),
      ).rejects.toBeInstanceOf(InsufficientStockException);

      expect(redis.delete).not.toHaveBeenCalled();
    });

    it('invalidates Redis cache after a successful quantity update', async () => {
      const sessionId = randomUUID();

      const created = await service.addItem(
        { kind: 'guest', sessionId },
        { productId, variantId, quantity: 1 },
      );

      const itemId = created.items[0].id;

      jest.clearAllMocks();

      await service.updateItem({ kind: 'guest', sessionId }, itemId, {
        quantity: 2,
      });

      expect(redis.delete).toHaveBeenCalled();
    });
  });

  it('removes expired guest carts lazily', async () => {
    const expiredSession = randomUUID();

    const cartRepo = dataSource.getRepository(Cart);
    const draft = cartRepo.create({
      sessionId: expiredSession,
      currency: Currency.NGN,
      expiresAt: new Date(Date.now() - 60_000),
    });
    const expiredCart = await cartRepo.save(draft);

    await dataSource.getRepository(CartItem).save({
      cartId: expiredCart.id,
      productId,
      variantId,
      quantity: 1,
      unitPrice: 10000,
    });

    const fetched = await service.getCart({
      kind: 'guest',
      sessionId: expiredSession,
    });

    expect(fetched.items).toHaveLength(0);

    const row = await cartRepo.findOne({
      where: { sessionId: expiredSession },
    });

    expect(row).toBeNull();
  });
});
