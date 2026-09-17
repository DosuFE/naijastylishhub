/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/require-await, @typescript-eslint/unbound-method, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call */
import { EntityManager } from 'typeorm';

import { InventoryReservationStatus } from '../../common/enums/inventory.enum';
import { ProductFulfilmentType } from '../../common/enums/product.enum';
import {
  InsufficientStockException,
  InvalidQuantityException,
  InvalidReservationException,
  VariantInactiveException,
  VariantNotFoundException,
} from './exceptions/inventory.exceptions';
import { InventoryService } from './inventory.service';
import { InventoryVariantSnapshot } from './types/inventory.types';

describe('InventoryService (unit)', () => {
  let service: InventoryService;
  let manager: jest.Mocked<EntityManager>;
  let dataSource: { transaction: jest.Mock };
  let productListCache: { invalidate: jest.Mock };
  let updateQueryBuilder: { execute: jest.Mock };

  const variantA = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const variantB = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const productId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

  const readyToWearSnapshot = (
    id: string,
    stock: number,
    reservedStock: number,
    isActive = true,
  ): InventoryVariantSnapshot => ({
    id,
    productId,
    stock,
    reservedStock,
    isActive,
    fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
  });

  beforeEach(() => {
    updateQueryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    manager = {
      query: jest.fn(),
      create: jest.fn((_entity, payload) => payload),
      save: jest.fn(async (_entity, payload) => ({
        ...payload,
        id: 'reservation-id-1',
        status: InventoryReservationStatus.ACTIVE,
        orderId: null,
        expiresAt: null,
      })),
      createQueryBuilder: jest.fn(() => updateQueryBuilder),
    } as unknown as jest.Mocked<EntityManager>;

    dataSource = {
      transaction: jest.fn(
        async (callback: (em: EntityManager) => Promise<unknown>) =>
          callback(manager),
      ),
    };

    productListCache = {
      invalidate: jest.fn().mockResolvedValue(undefined),
    };

    service = new InventoryService(
      dataSource as never,
      productListCache as never,
    );
  });

  it('invalidates product list cache after a successful owned reserve transaction', async () => {
    manager.query.mockResolvedValueOnce([readyToWearSnapshot(variantA, 10, 0)]);

    await service.reserve([{ variantId: variantA, quantity: 1 }]);

    expect(productListCache.invalidate).toHaveBeenCalled();
  });

  it('does not invalidate when reserve uses an external transaction manager', async () => {
    manager.query.mockResolvedValueOnce([readyToWearSnapshot(variantA, 10, 0)]);

    await service.reserve([{ variantId: variantA, quantity: 1 }], manager);

    expect(productListCache.invalidate).not.toHaveBeenCalled();
  });

  it('does not invalidate when reserve fails before the transaction completes', async () => {
    manager.query.mockResolvedValueOnce([readyToWearSnapshot(variantA, 1, 0)]);
    updateQueryBuilder.execute.mockResolvedValueOnce({ affected: 0 });

    await expect(
      service.reserve([{ variantId: variantA, quantity: 2 }]),
    ).rejects.toThrow(InsufficientStockException);

    expect(productListCache.invalidate).not.toHaveBeenCalled();
  });

  it('rejects non-positive quantities', async () => {
    await expect(
      service.reserve([{ variantId: variantA, quantity: 0 }]),
    ).rejects.toBeInstanceOf(InvalidQuantityException);
  });

  it('reserves inventory atomically for ready-to-wear variants', async () => {
    manager.query.mockResolvedValueOnce([readyToWearSnapshot(variantA, 10, 0)]);

    const result = await service.reserve([
      { variantId: variantA, quantity: 2 },
    ]);

    expect(result.reservations).toHaveLength(1);
    expect(manager.query).toHaveBeenCalledWith(
      expect.stringContaining('FOR UPDATE OF variant'),
      expect.any(Array),
    );
  });

  it('throws when stock is insufficient', async () => {
    const updateQueryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 0 }),
    };

    (manager.createQueryBuilder as jest.Mock).mockReturnValue(
      updateQueryBuilder,
    );
    manager.query.mockResolvedValueOnce([readyToWearSnapshot(variantA, 1, 0)]);

    await expect(
      service.reserve([{ variantId: variantA, quantity: 1 }]),
    ).rejects.toBeInstanceOf(InsufficientStockException);
  });

  it('throws when variant is inactive', async () => {
    manager.query.mockResolvedValueOnce([
      readyToWearSnapshot(variantA, 10, 0, false),
    ]);

    await expect(
      service.reserve([{ variantId: variantA, quantity: 1 }]),
    ).rejects.toBeInstanceOf(VariantInactiveException);
  });

  it('throws when variant does not exist', async () => {
    manager.query.mockResolvedValueOnce([]);

    await expect(
      service.reserve([{ variantId: variantA, quantity: 1 }]),
    ).rejects.toBeInstanceOf(VariantNotFoundException);
  });

  it('skips stock mutation for made-to-order variants', async () => {
    manager.query
      .mockResolvedValueOnce([
        {
          ...readyToWearSnapshot(variantA, 0, 0),
          fulfilmentType: ProductFulfilmentType.MADE_TO_ORDER,
        },
      ])
      .mockResolvedValueOnce(undefined);

    await service.reserve([{ variantId: variantA, quantity: 3 }]);

    expect(manager.createQueryBuilder).not.toHaveBeenCalled();
    expect(manager.query).toHaveBeenCalledTimes(2);
  });

  it('rolls back the entire reservation when one variant lacks stock', async () => {
    const updateQueryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest
        .fn()
        .mockResolvedValueOnce({ affected: 1 })
        .mockResolvedValueOnce({ affected: 0 }),
    };

    (manager.createQueryBuilder as jest.Mock).mockReturnValue(
      updateQueryBuilder,
    );
    manager.query.mockResolvedValueOnce([
      readyToWearSnapshot(variantA, 10, 0),
      readyToWearSnapshot(variantB, 0, 0),
    ]);

    await expect(
      service.reserve([
        { variantId: variantA, quantity: 5 },
        { variantId: variantB, quantity: 1 },
      ]),
    ).rejects.toBeInstanceOf(InsufficientStockException);
  });

  it('uses the supplied EntityManager without opening a nested transaction', async () => {
    const externalManager = {
      query: jest
        .fn()
        .mockResolvedValueOnce([readyToWearSnapshot(variantA, 5, 0)]),
      create: jest.fn((_entity, payload) => payload),
      save: jest.fn(async (_entity, payload) => ({
        ...payload,
        id: 'reservation-id-2',
        status: InventoryReservationStatus.ACTIVE,
        orderId: null,
        expiresAt: null,
      })),
      createQueryBuilder: jest.fn(() => ({
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      })),
    } as unknown as EntityManager;

    await service.reserve(
      [{ variantId: variantA, quantity: 1 }],
      externalManager,
    );

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });
});

describe('InventoryService release/commit (unit)', () => {
  let service: InventoryService;
  let manager: jest.Mocked<EntityManager>;
  let reservationQueryBuilder: {
    setLock: jest.Mock;
    where: jest.Mock;
    orderBy: jest.Mock;
    getMany: jest.Mock;
  };
  let updateQueryBuilder: {
    update: jest.Mock;
    set: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    execute: jest.Mock;
  };

  const reservationId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  const variantId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

  beforeEach(() => {
    reservationQueryBuilder = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        {
          id: reservationId,
          variantId,
          quantity: 2,
          status: InventoryReservationStatus.ACTIVE,
          orderId: null,
          expiresAt: null,
        },
      ]),
    };

    updateQueryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    manager = {
      query: jest.fn(),
      save: jest.fn(async (_entity, payload) => payload),
      createQueryBuilder: jest
        .fn()
        .mockReturnValueOnce(reservationQueryBuilder)
        .mockReturnValueOnce(updateQueryBuilder),
    } as unknown as jest.Mocked<EntityManager>;

    service = new InventoryService(
      {
        transaction: jest.fn(async (callback) => callback(manager)),
      } as never,
      {
        invalidate: jest.fn().mockResolvedValue(undefined),
      } as never,
    );

    manager.query
      .mockResolvedValueOnce([
        {
          id: variantId,
          productId: 'product-id',
          stock: 10,
          reservedStock: 6,
          isActive: true,
          fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
        },
      ])
      .mockResolvedValueOnce(undefined);
  });

  it('releases reserved stock without changing on-hand stock', async () => {
    await service.release({ reservationIds: [reservationId] });

    expect(updateQueryBuilder.execute).toHaveBeenCalled();
    expect(
      String(updateQueryBuilder.set.mock.calls[0]?.[0]?.reservedStock),
    ).toContain('"reservedStock" -');
    expect(updateQueryBuilder.set.mock.calls[0]?.[0]?.stock).toBeUndefined();
  });

  it('commits reserved stock by decrementing both stock and reservedStock', async () => {
    await service.commit({ reservationIds: [reservationId] });

    expect(updateQueryBuilder.execute).toHaveBeenCalled();
    expect(String(updateQueryBuilder.set.mock.calls[0]?.[0]?.stock)).toContain(
      'stock -',
    );
  });

  it('rejects releasing reservations that are not active', async () => {
    reservationQueryBuilder.getMany.mockResolvedValue([
      {
        id: reservationId,
        variantId,
        quantity: 2,
        status: InventoryReservationStatus.RELEASED,
        orderId: null,
        expiresAt: null,
      },
    ]);

    await expect(
      service.release({ reservationIds: [reservationId] }),
    ).rejects.toBeInstanceOf(InvalidReservationException);
  });
});

describe('InventoryService secureInventoryForOrderSettlement (unit)', () => {
  let service: InventoryService;
  let manager: jest.Mocked<EntityManager>;
  let reservationQueryBuilder: {
    setLock: jest.Mock;
    where: jest.Mock;
    orderBy: jest.Mock;
    getMany: jest.Mock;
  };
  let updateQueryBuilder: {
    update: jest.Mock;
    set: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    execute: jest.Mock;
  };

  const orderId = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
  const variantId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const reservationId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

  beforeEach(() => {
    reservationQueryBuilder = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    };

    updateQueryBuilder = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    manager = {
      find: jest.fn(),
      query: jest.fn(),
      create: jest.fn((_entity, payload) => payload),
      save: jest.fn(async (_entity, payload) => ({
        ...payload,
        id: 'new-reservation-id',
        status: InventoryReservationStatus.ACTIVE,
      })),
      createQueryBuilder: jest.fn((_entity, alias) => {
        if (alias === 'reservation') {
          return reservationQueryBuilder;
        }

        return updateQueryBuilder;
      }),
    } as unknown as jest.Mocked<EntityManager>;

    service = new InventoryService(
      {
        transaction: jest.fn(async (callback) => callback(manager)),
      } as never,
      {
        invalidate: jest.fn().mockResolvedValue(undefined),
      } as never,
    );
  });

  it('returns early when required inventory is already committed', async () => {
    manager.find.mockResolvedValue([{ variantId, quantity: 2, orderId }]);
    reservationQueryBuilder.getMany.mockResolvedValue([
      {
        id: reservationId,
        variantId,
        quantity: 2,
        status: InventoryReservationStatus.COMMITTED,
        orderId,
      },
    ]);

    await service.secureInventoryForOrderSettlement(manager, orderId);

    expect(updateQueryBuilder.execute).not.toHaveBeenCalled();
  });

  it('commits active reservations for the order', async () => {
    manager.find.mockResolvedValue([{ variantId, quantity: 2, orderId }]);
    reservationQueryBuilder.getMany.mockResolvedValue([
      {
        id: reservationId,
        variantId,
        quantity: 2,
        status: InventoryReservationStatus.ACTIVE,
        orderId,
      },
    ]);
    manager.query.mockResolvedValue([
      {
        id: variantId,
        productId: 'product-id',
        stock: 10,
        reservedStock: 2,
        isActive: true,
        fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
      },
    ]);

    await service.secureInventoryForOrderSettlement(manager, orderId);

    expect(updateQueryBuilder.execute).toHaveBeenCalled();
    expect(String(updateQueryBuilder.set.mock.calls[0]?.[0]?.stock)).toContain(
      'stock -',
    );
  });

  it('re-reserves and commits when prior reservations were released', async () => {
    manager.find.mockResolvedValue([{ variantId, quantity: 2, orderId }]);

    let reservationQueryCalls = 0;
    reservationQueryBuilder.getMany.mockImplementation(async () => {
      reservationQueryCalls += 1;

      if (reservationQueryCalls === 1) {
        return [
          {
            id: reservationId,
            variantId,
            quantity: 2,
            status: InventoryReservationStatus.RELEASED,
            orderId,
          },
        ];
      }

      return [
        {
          id: 'new-reservation-id',
          variantId,
          quantity: 2,
          status: InventoryReservationStatus.ACTIVE,
          orderId,
        },
      ];
    });

    manager.query
      .mockResolvedValueOnce([
        {
          id: variantId,
          productId: 'product-id',
          stock: 10,
          reservedStock: 0,
          isActive: true,
          fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
        },
      ])
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce([
        {
          id: variantId,
          productId: 'product-id',
          stock: 10,
          reservedStock: 2,
          isActive: true,
          fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
        },
      ])
      .mockResolvedValue(undefined);

    await service.secureInventoryForOrderSettlement(manager, orderId);

    expect(updateQueryBuilder.execute).toHaveBeenCalled();
    expect(manager.save).toHaveBeenCalled();
  });

  it('throws when stock is unavailable during re-reservation', async () => {
    manager.find.mockResolvedValue([{ variantId, quantity: 2, orderId }]);
    reservationQueryBuilder.getMany.mockResolvedValue([
      {
        id: reservationId,
        variantId,
        quantity: 2,
        status: InventoryReservationStatus.RELEASED,
        orderId,
      },
    ]);
    manager.query.mockResolvedValue([
      {
        id: variantId,
        productId: 'product-id',
        stock: 1,
        reservedStock: 0,
        isActive: true,
        fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
      },
    ]);
    updateQueryBuilder.execute.mockResolvedValueOnce({ affected: 0 });

    await expect(
      service.secureInventoryForOrderSettlement(manager, orderId),
    ).rejects.toBeInstanceOf(InsufficientStockException);
  });
});
