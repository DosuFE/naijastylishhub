/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
import { randomUUID } from 'crypto';

import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config();

const describeWithDb = process.env.DATABASE_URL ? describe : describe.skip;

jest.setTimeout(120_000);

import { InventoryReservationStatus } from '../../common/enums/inventory.enum';
import {
  ProductFulfilmentType,
  ProductStatus,
} from '../../common/enums/product.enum';
import { Phase221252InventoryReservationFoundation1735123456794 } from '../../database/migrations/1735123456794-Phase221252InventoryReservationFoundation';
import { ENTITIES } from '../../database/entities';
import { InsufficientStockException } from './exceptions/inventory.exceptions';
import { InventoryService } from './inventory.service';

describeWithDb('InventoryService concurrency (PostgreSQL)', () => {
  const suffix = randomUUID().slice(0, 8);
  const categoryId = randomUUID();
  const productId = randomUUID();
  const variantId = randomUUID();
  const variantBId = randomUUID();
  const madeToOrderProductId = randomUUID();
  const madeToOrderVariantId = randomUUID();

  let dataSource: DataSource;
  let service: InventoryService;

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

    const migration =
      new Phase221252InventoryReservationFoundation1735123456794();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await migration.up(queryRunner);
    await queryRunner.release();

    service = new InventoryService(dataSource, {
      invalidate: jest.fn().mockResolvedValue(undefined),
    } as never);

    await dataSource.query(
      `
        INSERT INTO categories (
          id, name, slug, "isActive", depth, position, "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, true, 0, 0, NOW(), NOW())
      `,
      [categoryId, `Inventory Test ${suffix}`, `inventory-test-${suffix}`],
    );

    await dataSource.query(
      `
        INSERT INTO products (
          id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
          "totalStock", "reservedStock", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, 10000, $4, $5, $6, 0, 0, NOW(), NOW())
      `,
      [
        productId,
        `Inventory Product ${suffix}`,
        `inventory-product-${suffix}`,
        categoryId,
        ProductStatus.ACTIVE,
        ProductFulfilmentType.READY_TO_WEAR,
      ],
    );

    await dataSource.query(
      `
        INSERT INTO product_variants (
          id, "productId", stock, "reservedStock", "isActive", size, color,
          "createdAt", "updatedAt"
        ) VALUES
          ($1, $2, 10, 0, true, 'M', 'BLUE', NOW(), NOW()),
          ($3, $2, 0, 0, true, 'L', 'RED', NOW(), NOW())
      `,
      [variantId, productId, variantBId],
    );

    await dataSource.query(
      `
        INSERT INTO products (
          id, name, slug, "basePrice", "categoryId", status, "fulfilmentType",
          "totalStock", "reservedStock", "createdAt", "updatedAt"
        ) VALUES ($1, $2, $3, 15000, $4, $5, $6, 0, 0, NOW(), NOW())
      `,
      [
        madeToOrderProductId,
        `Inventory MTO ${suffix}`,
        `inventory-mto-${suffix}`,
        categoryId,
        ProductStatus.ACTIVE,
        ProductFulfilmentType.MADE_TO_ORDER,
      ],
    );

    await dataSource.query(
      `
        INSERT INTO product_variants (
          id, "productId", stock, "reservedStock", "isActive", size, color,
          "createdAt", "updatedAt"
        ) VALUES ($1, $2, 0, 0, true, 'ONE_SIZE', 'DEFAULT', NOW(), NOW())
      `,
      [madeToOrderVariantId, madeToOrderProductId],
    );
  }, 120_000);

  afterAll(async () => {
    if (!dataSource?.isInitialized) {
      return;
    }

    await dataSource.query(
      `DELETE FROM inventory_reservations WHERE "variantId" = ANY($1::uuid[])`,
      [[variantId, variantBId, madeToOrderVariantId]],
    );
    await dataSource.query(
      `DELETE FROM product_variants WHERE id = ANY($1::uuid[])`,
      [[variantId, variantBId, madeToOrderVariantId]],
    );
    await dataSource.query(`DELETE FROM products WHERE id = ANY($1::uuid[])`, [
      [productId, madeToOrderProductId],
    ]);
    await dataSource.query(`DELETE FROM categories WHERE id = $1`, [
      categoryId,
    ]);
    await dataSource.destroy();
  });

  const resetVariant = async (
    id: string,
    stock: number,
    reservedStock: number,
    isActive = true,
  ) => {
    await dataSource.query(
      `
        UPDATE product_variants
        SET stock = $2, "reservedStock" = $3, "isActive" = $4, "updatedAt" = NOW()
        WHERE id = $1
      `,
      [id, stock, reservedStock, isActive],
    );

    const [{ productId: parentProductId }] = await dataSource.query(
      `SELECT "productId" FROM product_variants WHERE id = $1`,
      [id],
    );

    await dataSource.query(
      `
        UPDATE products AS product
        SET
          "totalStock" = totals.stock_sum,
          "reservedStock" = totals.reserved_sum,
          "updatedAt" = NOW()
        FROM (
          SELECT
            SUM(stock) AS stock_sum,
            SUM("reservedStock") AS reserved_sum
          FROM product_variants
          WHERE "productId" = $1
        ) AS totals
        WHERE product.id = $1
      `,
      [parentProductId],
    );
  };

  const readVariant = async (id: string) => {
    const [row] = await dataSource.query(
      `
        SELECT stock, "reservedStock"
        FROM product_variants
        WHERE id = $1
      `,
      [id],
    );

    return {
      stock: Number(row.stock),
      reservedStock: Number(row.reservedStock),
      availableStock: Number(row.stock) - Number(row.reservedStock),
    };
  };

  beforeEach(async () => {
    await dataSource.query(
      `DELETE FROM inventory_reservations WHERE "variantId" = ANY($1::uuid[])`,
      [[variantId, variantBId, madeToOrderVariantId]],
    );
    await resetVariant(variantId, 10, 0);
    await resetVariant(variantBId, 0, 0);
    await resetVariant(madeToOrderVariantId, 0, 0);
  });

  it('allows exactly one concurrent reservation for the last unit', async () => {
    await resetVariant(variantId, 1, 0);

    const outcomes = await Promise.allSettled([
      service.reserve([{ variantId, quantity: 1 }]),
      service.reserve([{ variantId, quantity: 1 }]),
    ]);

    const successes = outcomes.filter(
      (outcome) => outcome.status === 'fulfilled',
    );
    const failures = outcomes.filter(
      (outcome) => outcome.status === 'rejected',
    );

    if (successes.length !== 1) {
      const reasons = failures.map((outcome) =>
        outcome.status === 'rejected' ? String(outcome.reason) : '',
      );
      throw new Error(
        `Expected one success and one failure, got ${successes.length} successes. Failures: ${reasons.join(' | ')}`,
      );
    }

    expect(failures).toHaveLength(1);
    expect(
      failures[0]?.status === 'rejected' ? failures[0].reason : null,
    ).toBeInstanceOf(InsufficientStockException);

    const variant = await readVariant(variantId);
    expect(variant).toEqual({ stock: 1, reservedStock: 1, availableStock: 0 });
  });

  it('allows only one of two competing multi-unit reservations', async () => {
    await resetVariant(variantId, 10, 0);

    const outcomes = await Promise.allSettled([
      service.reserve([{ variantId, quantity: 6 }]),
      service.reserve([{ variantId, quantity: 5 }]),
    ]);

    const successes = outcomes.filter(
      (outcome) => outcome.status === 'fulfilled',
    );
    const failures = outcomes.filter(
      (outcome) => outcome.status === 'rejected',
    );

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);

    const variant = await readVariant(variantId);
    expect([5, 6]).toContain(variant.reservedStock);
    expect(variant.reservedStock).toBeLessThanOrEqual(variant.stock);
    expect(variant.availableStock).toBeGreaterThanOrEqual(0);
  });

  it('releases reserved stock without changing on-hand stock', async () => {
    await resetVariant(variantId, 10, 0);
    const reserved = await service.reserve([{ variantId, quantity: 6 }]);

    const result = await service.release({
      reservationIds: [reserved.reservations[0].id],
    });

    expect(result.reservations[0]?.status).toBe(
      InventoryReservationStatus.RELEASED,
    );

    const variant = await readVariant(variantId);
    expect(variant).toEqual({
      stock: 10,
      reservedStock: 0,
      availableStock: 10,
    });
  });

  it('commits reserved stock by decrementing both stock and reservedStock', async () => {
    await resetVariant(variantId, 10, 0);
    const reserved = await service.reserve([
      { variantId, quantity: 2 },
      { variantId, quantity: 4 },
    ]);

    const result = await service.commit({
      reservationIds: [reserved.reservations[0].id],
    });

    expect(result.reservations[0]?.status).toBe(
      InventoryReservationStatus.COMMITTED,
    );

    const variant = await readVariant(variantId);
    expect(variant).toEqual({ stock: 8, reservedStock: 4, availableStock: 4 });
  });

  it('rejects invalid release amounts without corrupting inventory', async () => {
    await resetVariant(variantId, 10, 0);
    const reserved = await service.reserve([{ variantId, quantity: 2 }]);

    await dataSource.query(
      `UPDATE inventory_reservations SET quantity = 6 WHERE id = $1`,
      [reserved.reservations[0].id],
    );

    await expect(
      service.release({ reservationIds: [reserved.reservations[0].id] }),
    ).rejects.toThrow();

    const variant = await readVariant(variantId);
    expect(variant).toEqual({ stock: 10, reservedStock: 2, availableStock: 8 });
  });

  it('rejects invalid commit amounts without corrupting inventory', async () => {
    await resetVariant(variantId, 10, 0);
    const reserved = await service.reserve([{ variantId, quantity: 2 }]);

    await dataSource.query(
      `UPDATE inventory_reservations SET quantity = 4 WHERE id = $1`,
      [reserved.reservations[0].id],
    );

    await expect(
      service.commit({ reservationIds: [reserved.reservations[0].id] }),
    ).rejects.toThrow();

    const variant = await readVariant(variantId);
    expect(variant).toEqual({ stock: 10, reservedStock: 2, availableStock: 8 });
  });

  it('rolls back the entire reservation when any line item lacks stock', async () => {
    await resetVariant(variantId, 10, 0);
    await resetVariant(variantBId, 0, 0);

    await expect(
      service.reserve([
        { variantId, quantity: 5 },
        { variantId: variantBId, quantity: 1 },
      ]),
    ).rejects.toBeInstanceOf(InsufficientStockException);

    expect(await readVariant(variantId)).toEqual({
      stock: 10,
      reservedStock: 0,
      availableStock: 10,
    });
    expect(await readVariant(variantBId)).toEqual({
      stock: 0,
      reservedStock: 0,
      availableStock: 0,
    });
  });

  it('reserves made-to-order variants without mutating stock counters', async () => {
    const result = await service.reserve([
      { variantId: madeToOrderVariantId, quantity: 2 },
    ]);

    expect(result.reservations).toHaveLength(1);

    const variant = await readVariant(madeToOrderVariantId);
    expect(variant).toEqual({ stock: 0, reservedStock: 0, availableStock: 0 });
  });
});
