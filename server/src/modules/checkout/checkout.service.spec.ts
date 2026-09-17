import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { OrderStatus } from '../../common/enums/order.enum';
import { Currency, PaymentStatus } from '../../common/enums/payment.enum';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartService } from '../cart/cart.service';
import { CartCatalogService } from '../cart/services/cart-catalog.service';
import { InventoryService } from '../inventory/inventory.service';
import { OrderItem } from '../orders/entities/order-item.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { Payment } from '../payments/entities/payment.entity';
import { AddressesService } from '../users/addresses.service';
import { AddressType } from '../../common/enums/user.enum';
import { CheckoutService } from './checkout.service';
import {
  CheckoutInProgressException,
  CheckoutPriceChangedException,
  EmptyCartCheckoutException,
} from './exceptions/checkout.exceptions';

describe('CheckoutService', () => {
  let service: CheckoutService;

  const userId = '11111111-1111-1111-1111-111111111111';
  const addressId = '22222222-2222-4222-8222-222222222222';
  const productId = '33333333-3333-3333-3333-333333333333';
  const variantId = '44444444-4444-4444-4444-444444444444';

  const cartService = {
    getCart: jest.fn(),
    getLockedUserCartWithItems: jest.fn(),
  };

  const catalog = {
    validateLineInput: jest.fn(),
  };

  const addresses = {
    getAddress: jest.fn(),
  };

  const inventory = {
    reserve: jest.fn(),
  };

  const redis = {
    getJson: jest.fn(),
    setJson: jest.fn(),
    incrementWithTtl: jest.fn(),
    delete: jest.fn(),
  };

  const transactionManager = {
    save: jest.fn(async (_entity, value) => {
      if (Array.isArray(value)) {
        return value.map((item, index) => ({ ...item, id: `saved-${index}` }));
      }

      return { ...value, id: 'order-id' };
    }),
    create: jest.fn((_entity, value) => value),
  };

  const dataSource = {
    transaction: jest.fn(async (callback) => callback(transactionManager)),
  };

  const address = {
    id: addressId,
    label: 'Home',
    type: AddressType.SHIPPING,
    recipientName: 'Ada Okafor',
    phone: '+2348031234567',
    alternatePhone: null,
    addressLine1: '12 Admiralty Way',
    addressLine2: null,
    city: 'Lekki',
    state: 'Lagos',
    postalCode: null,
    country: 'Nigeria',
    landmark: null,
    deliveryInstructions: null,
    isDefault: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const product = {
    id: productId,
    name: 'Ankara Dress',
    slug: 'ankara-dress',
    sku: 'ANK-001',
    designerId: null,
    images: [{ url: 'https://cdn.example/image.jpg', position: 0 }],
  };

  const variant = {
    id: variantId,
    sku: 'ANK-001-M',
    size: 'M',
    color: 'Blue',
    price: 15000,
    isActive: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    cartService.getCart.mockResolvedValue({
      items: [
        {
          productId,
          variantId,
          quantity: 1,
          unitPrice: 15000,
          customization: null,
        },
      ],
    });

    cartService.getLockedUserCartWithItems.mockResolvedValue({
      items: [
        {
          productId,
          variantId,
          quantity: 1,
          unitPrice: 15000,
          customization: null,
        },
      ],
    });

    addresses.getAddress.mockResolvedValue(address);

    catalog.validateLineInput.mockResolvedValue({
      product,
      variant,
      unitPrice: 15000,
      customization: null,
    });

    inventory.reserve.mockResolvedValue({ reservations: [{ id: 'res-1' }] });

    redis.getJson.mockResolvedValue(null);
    redis.incrementWithTtl.mockResolvedValue(1);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CheckoutService,
        { provide: CartService, useValue: cartService },
        { provide: CartCatalogService, useValue: catalog },
        { provide: AddressesService, useValue: addresses },
        { provide: InventoryService, useValue: inventory },
        { provide: RedisService, useValue: redis },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(CheckoutService);
  });

  it('rejects checkout when the cart is empty', async () => {
    cartService.getCart.mockResolvedValue({ items: [] });

    await expect(
      service.submitCheckout(userId, { addressId }),
    ).rejects.toBeInstanceOf(EmptyCartCheckoutException);
  });

  it('requires the address to belong to the signed-in user', async () => {
    addresses.getAddress.mockRejectedValue(
      new NotFoundException('Address not found'),
    );

    await expect(
      service.submitCheckout(userId, { addressId }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects checkout when prices changed', async () => {
    catalog.validateLineInput.mockResolvedValue({
      product,
      variant,
      unitPrice: 16000,
      customization: null,
    });

    await expect(
      service.submitCheckout(userId, { addressId }),
    ).rejects.toBeInstanceOf(CheckoutPriceChangedException);
  });

  it('initializes refundedAmount to zero on newly created orders', async () => {
    await service.submitCheckout(userId, { addressId });

    const orderCreateCall = transactionManager.create.mock.calls.find(
      ([entity]) => entity === Order,
    ) as [typeof Order, { refundedAmount?: number | null }] | undefined;

    expect(orderCreateCall?.[1]).toEqual(
      expect.objectContaining({
        refundedAmount: 0,
      }),
    );
  });

  it('creates a pending order, payment, reservation, and status history', async () => {
    const result = await service.submitCheckout(userId, { addressId });

    expect(result.status).toBe(OrderStatus.PENDING);
    expect(result.currency).toBe(Currency.NGN);
    expect(result.subtotal).toBe('15000.00');
    expect(result.shipping).toBe('0.00');
    expect(result.total).toBe('15000.00');
    expect(result.orderNumber).toMatch(/^NSH-/);
    expect(result.paymentReference).toMatch(/^NSHPAY-/);

    expect(transactionManager.create).toHaveBeenCalledWith(
      Order,
      expect.objectContaining({
        userId,
        status: OrderStatus.PENDING,
        subtotal: 15000,
        discountTotal: 0,
        shippingFee: 0,
        taxTotal: 0,
        refundedAmount: 0,
        grandTotal: 15000,
      }),
    );

    expect(transactionManager.create).toHaveBeenCalledWith(
      OrderItem,
      expect.objectContaining({
        productId,
        variantId,
        unitPrice: 15000,
        lineTotal: 15000,
        productName: 'Ankara Dress',
      }),
    );

    expect(transactionManager.create).toHaveBeenCalledWith(
      OrderStatusHistory,
      expect.objectContaining({
        toStatus: OrderStatus.PENDING,
        changedById: userId,
      }),
    );

    expect(transactionManager.create).toHaveBeenCalledWith(
      Payment,
      expect.objectContaining({
        status: PaymentStatus.PENDING,
        amount: 15000,
        providerFee: 0,
        refundedAmount: 0,
      }),
    );

    expect(inventory.reserve).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          variantId,
          quantity: 1,
          orderId: 'order-id',
        }),
      ],
      transactionManager,
    );

    expect(cartService.getCart).toHaveBeenCalledWith({ kind: 'user', userId });
  });

  it('returns a cached response for duplicate idempotency keys', async () => {
    const cached = {
      orderNumber: 'NSH-CACHED01',
      paymentReference: 'NSHPAY-CACHED',
      status: OrderStatus.PENDING,
      subtotal: '15000.00',
      shipping: '0.00',
      total: '15000.00',
      currency: Currency.NGN,
    };

    redis.getJson.mockResolvedValueOnce(cached);

    await expect(
      service.submitCheckout(userId, { addressId }, 'idem-123'),
    ).resolves.toEqual(cached);

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects concurrent duplicate checkout attempts', async () => {
    redis.incrementWithTtl.mockResolvedValue(2);

    await expect(
      service.submitCheckout(userId, { addressId }, 'idem-123'),
    ).rejects.toBeInstanceOf(CheckoutInProgressException);
  });
});
