/* eslint-disable @typescript-eslint/require-await, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { CacheKeys } from '../../common/constants/cache-keys.constant';
import { Currency } from '../../common/enums/payment.enum';
import { ProductFulfilmentType } from '../../common/enums/product.enum';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { InsufficientStockException } from '../inventory/exceptions/inventory.exceptions';
import { Product } from '../products/entities/product.entity';
import { CartService } from './cart.service';
import { CartCatalogService } from './services/cart-catalog.service';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';

describe('CartService (unit)', () => {
  let service: CartService;
  let carts: jest.Mocked<Repository<Cart>>;
  let redis: jest.Mocked<Pick<RedisService, 'getJson' | 'setJson' | 'delete'>>;
  let catalog: jest.Mocked<CartCatalogService>;
  let transactionManager: {
    createQueryBuilder: jest.Mock;
    save: jest.Mock;
    create: jest.Mock;
    delete: jest.Mock;
    query: jest.Mock;
  };

  const product = {
    id: 'product-1',
    fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
    effectivePrice: 5000,
    availableStock: 10,
    variants: [],
    images: [],
  } as unknown as Product;

  beforeEach(async () => {
    transactionManager = {
      createQueryBuilder: jest.fn(),
      save: jest.fn(async (entity, payload) => ({
        ...(payload ?? entity),
        id: 'cart-1',
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        items: [],
      })),
      create: jest.fn((_entity, payload) => payload),
      delete: jest.fn(async () => ({ affected: 1 })),
      query: jest.fn(async () => undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        {
          provide: getRepositoryToken(Cart),
          useValue: {
            findOne: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(CartItem),
          useValue: {
            delete: jest.fn(),
          },
        },
        {
          provide: CartCatalogService,
          useValue: {
            validateLineInput: jest.fn(),
            validateQuantityChange: jest.fn(),
          },
        },
        {
          provide: RedisService,
          useValue: {
            getJson: jest.fn(),
            setJson: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: jest.fn(async (callback) =>
              callback(transactionManager),
            ),
            manager: transactionManager,
          },
        },
      ],
    }).compile();

    service = module.get(CartService);
    carts = module.get(getRepositoryToken(Cart));
    redis = module.get(RedisService);
    catalog = module.get(CartCatalogService);
  });

  it('returns cached cart when version matches PostgreSQL metadata', async () => {
    const updatedAt = new Date('2026-01-01T00:00:00.000Z');

    carts.findOne.mockResolvedValue({
      id: 'cart-1',
      updatedAt,
      expiresAt: new Date(Date.now() + 86_400_000),
    } as Cart);

    redis.getJson.mockResolvedValue({
      version: updatedAt.toISOString(),
      cart: {
        id: 'cart-1',
        currency: Currency.NGN,
        itemCount: 1,
        subtotal: 5000,
        items: [],
        isGuest: true,
        expiresAt: null,
      },
    });

    const result = await service.getCart({
      kind: 'guest',
      sessionId: 'session-1',
    });

    expect(result.id).toBe('cart-1');
    expect(redis.getJson).toHaveBeenCalledWith(
      CacheKeys.cartSession('session-1'),
    );
  });

  it('stores server-side unit price when adding an item', async () => {
    catalog.validateLineInput.mockResolvedValue({
      product,
      variant: null,
      unitPrice: 5000,
      customization: null,
    });

    const lineQuery = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };

    const cartQuery = {
      setLock: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getOne: jest
        .fn()
        .mockResolvedValueOnce({
          id: 'cart-1',
          sessionId: 'session-1',
          expiresAt: new Date('2026-02-01T00:00:00.000Z'),
        })
        .mockResolvedValueOnce({
          id: 'cart-1',
          currency: Currency.NGN,
          userId: null,
          expiresAt: new Date('2026-02-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          items: [
            {
              id: 'item-1',
              productId: 'product-1',
              variantId: null,
              quantity: 1,
              unitPrice: 5000,
              customization: null,
              note: null,
              product,
              variant: null,
            },
          ],
        }),
    };

    const loadQuery = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    };

    transactionManager.createQueryBuilder.mockImplementation((entity) => {
      if (entity === Cart) {
        return cartQuery;
      }

      if (entity === CartItem) {
        return lineQuery;
      }

      return loadQuery;
    });

    const result = await service.addItem(
      { kind: 'guest', sessionId: 'session-1' },
      {
        productId: 'product-1',
        quantity: 1,
      },
    );

    expect(transactionManager.save).toHaveBeenCalledWith(
      CartItem,
      expect.objectContaining({ unitPrice: 5000 }),
    );
    expect(result.items[0]?.unitPrice).toBe(5000);
    expect(redis.delete).toHaveBeenCalled();
  });

  it('locks cart items by id without relation joins when updating quantity', async () => {
    const lockedItemQuery = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'item-1',
        cartId: 'cart-1',
        productId: 'product-1',
        variantId: 'variant-1',
        quantity: 2,
        unitPrice: 5000,
        customization: null,
        note: null,
      }),
    };

    const cartQuery = {
      setLock: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getOne: jest
        .fn()
        .mockResolvedValueOnce({
          id: 'cart-1',
          userId: 'user-1',
          expiresAt: null,
        })
        .mockResolvedValueOnce({
          id: 'cart-1',
          currency: Currency.NGN,
          userId: 'user-1',
          expiresAt: null,
          updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          items: [
            {
              id: 'item-1',
              productId: 'product-1',
              variantId: 'variant-1',
              quantity: 3,
              unitPrice: 5000,
              customization: null,
              note: null,
              product,
              variant: null,
            },
          ],
        }),
    };

    transactionManager.createQueryBuilder.mockImplementation((entity) => {
      if (entity === Cart) {
        return cartQuery;
      }

      if (entity === CartItem) {
        return lockedItemQuery;
      }

      return cartQuery;
    });

    catalog.validateLineInput.mockResolvedValue({
      product,
      variant: null,
      unitPrice: 5000,
      customization: null,
    });

    await service.updateItem({ kind: 'user', userId: 'user-1' }, 'item-1', {
      quantity: 3,
    });

    expect(lockedItemQuery.setLock).toHaveBeenCalledWith('pessimistic_write');
    expect(lockedItemQuery.where).toHaveBeenCalledWith('item.id = :itemId', {
      itemId: 'item-1',
    });
    expect(lockedItemQuery.andWhere).toHaveBeenCalledWith(
      'item.cartId = :cartId',
      { cartId: 'cart-1' },
    );
    expect(lockedItemQuery.leftJoinAndSelect).not.toHaveBeenCalled();
    expect(lockedItemQuery.innerJoinAndSelect).not.toHaveBeenCalled();
    // eslint-disable-next-line @typescript-eslint/unbound-method -- jest mock on injected service
    expect(catalog.validateLineInput).toHaveBeenCalledWith({
      productId: 'product-1',
      variantId: 'variant-1',
      quantity: 3,
      customization: null,
    });
    expect(transactionManager.save).toHaveBeenCalledWith(
      CartItem,
      expect.objectContaining({ quantity: 3 }),
    );
    expect(redis.delete).toHaveBeenCalled();
  });

  it('does not invalidate cache when updateItem validation fails', async () => {
    transactionManager.createQueryBuilder.mockReturnValue({
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'item-1',
        cartId: 'cart-1',
        productId: 'product-1',
        variantId: 'variant-1',
        quantity: 2,
        unitPrice: 5000,
        customization: null,
        note: null,
      }),
    });

    catalog.validateLineInput.mockRejectedValue(
      new InsufficientStockException('variant-1'),
    );

    await expect(
      service.updateItem({ kind: 'user', userId: 'user-1' }, 'item-1', {
        quantity: 99,
      }),
    ).rejects.toBeInstanceOf(InsufficientStockException);

    expect(redis.delete).not.toHaveBeenCalled();
  });

  it('surfaces insufficient stock without reserving inventory', async () => {
    catalog.validateLineInput.mockRejectedValue(
      new InsufficientStockException('variant-1'),
    );

    transactionManager.createQueryBuilder.mockReturnValue({
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue({
        id: 'cart-1',
        userId: 'user-1',
        expiresAt: null,
      }),
    });

    await expect(
      service.addItem(
        { kind: 'user', userId: 'user-1' },
        {
          productId: 'product-1',
          variantId: 'variant-1',
          quantity: 99,
        },
      ),
    ).rejects.toBeInstanceOf(InsufficientStockException);
  });
});
