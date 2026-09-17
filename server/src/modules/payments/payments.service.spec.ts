import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { OrderStatus } from '../../common/enums/order.enum';
import {
  Currency,
  PaymentProvider,
  PaymentStatus,
} from '../../common/enums/payment.enum';
import { toKobo } from '../../common/utils/money.util';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartService } from '../cart/cart.service';
import { InsufficientStockException } from '../inventory/exceptions/inventory.exceptions';
import { InventoryService } from '../inventory/inventory.service';
import { OrdersService } from '../orders/orders.service';
import { UsersService } from '../users/users.service';
import { Payment } from './entities/payment.entity';
import {
  OrderNotPayableException,
  PaymentNotFoundException,
  PaymentSettlementInventoryException,
} from './exceptions/payment.exceptions';
import { PaystackClient } from './paystack/paystack.client';
import { PaymentsService } from './payments.service';

jest.mock('./paystack/paystack-signature.util', () => ({
  verifyPaystackSignature: jest.fn(() => true),
}));

describe('PaymentsService', () => {
  let service: PaymentsService;
  let warnSpy: jest.SpyInstance;

  const userId = '11111111-1111-1111-1111-111111111111';
  const orderId = '22222222-2222-2222-2222-222222222222';
  const orderNumber = 'NSH-TEST1234';
  const reference = 'NSHPAY-TEST1234';
  const variantId = '44444444-4444-4444-4444-444444444444';

  const payment: Payment = {
    id: '33333333-3333-3333-3333-333333333333',
    reference,
    providerReference: null,
    orderId,
    userId,
    provider: PaymentProvider.PAYSTACK,
    status: PaymentStatus.PENDING,
    amount: 15000,
    currency: Currency.NGN,
    providerFee: 0,
    refundedAmount: 0,
    channel: null,
    authorizationUrl: null,
    accessCode: null,
    failureReason: null,
    paidAt: null,
    verifiedAt: null,
    webhookEventId: null,
    initializeResponse: null,
    verificationResponse: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    order: {
      id: orderId,
      orderNumber,
      userId,
      status: OrderStatus.PENDING,
    } as Payment['order'],
  } as Payment;

  const paymentsRepository = {
    findOne: jest.fn(),
    save: jest.fn(async (value) => value),
  };

  const ordersService = {
    findByOrderNumberForUser: jest.fn(),
    markPaidAndProcessing: jest.fn(),
  };

  const usersService = {
    findById: jest.fn(),
  };

  const paystackClient = {
    getSecretKey: jest.fn(() => 'sk_test_secret'),
    initializeTransaction: jest.fn(),
    verifyTransaction: jest.fn(),
  };

  const inventoryService = {
    secureInventoryForOrderSettlement: jest.fn(),
    commit: jest.fn(),
  };

  const cartService = {
    clearUserCartInTransaction: jest.fn(),
    invalidateUserCartCache: jest.fn(),
  };

  const redis = {
    exists: jest.fn(),
    set: jest.fn(),
  };

  const transactionManager = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(async (_entity, value) => value),
  };

  const dataSource = {
    transaction: jest.fn(async (callback) => callback(transactionManager)),
  };

  const verifiedSuccess = {
    id: 12345,
    status: 'success' as const,
    reference,
    amount: toKobo(15000),
    currency: Currency.NGN,
    paid_at: new Date().toISOString(),
    channel: 'card',
    fees: 10000,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    ordersService.findByOrderNumberForUser.mockResolvedValue({
      id: orderId,
      orderNumber,
      userId,
      status: OrderStatus.PENDING,
    });

    paymentsRepository.findOne.mockImplementation(async (options) => {
      if (options?.where?.reference === reference) {
        return { ...payment, order: payment.order };
      }

      if (options?.where?.orderId === orderId) {
        return payment;
      }

      return null;
    });

    usersService.findById.mockResolvedValue({
      id: userId,
      email: 'ada@example.com',
    });

    paystackClient.initializeTransaction.mockResolvedValue({
      authorization_url: 'https://checkout.paystack.com/test',
      access_code: 'access-code',
      reference,
    });

    transactionManager.findOne.mockImplementation(async (_entity, options) => {
      if (options?.where?.reference === reference) {
        return { ...payment };
      }

      return null;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: getRepositoryToken(Payment), useValue: paymentsRepository },
        { provide: OrdersService, useValue: ordersService },
        { provide: UsersService, useValue: usersService },
        { provide: PaystackClient, useValue: paystackClient },
        { provide: InventoryService, useValue: inventoryService },
        { provide: CartService, useValue: cartService },
        { provide: RedisService, useValue: redis },
        { provide: DataSource, useValue: dataSource },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((_key: string, defaultValue?: string) => defaultValue),
          },
        },
      ],
    }).compile();

    service = module.get(PaymentsService);

    inventoryService.secureInventoryForOrderSettlement.mockResolvedValue(
      undefined,
    );
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it('initializes Paystack with the server-side amount in kobo', async () => {
    const result = await service.initializePayment(userId, orderNumber);

    expect(paystackClient.initializeTransaction).toHaveBeenCalledWith({
      email: 'ada@example.com',
      amount: toKobo(15000),
      reference,
      currency: Currency.NGN,
      callback_url: 'http://localhost:3000/checkout/payment-callback',
    });
    expect(result.authorizationUrl).toBe('https://checkout.paystack.com/test');
  });

  it('rejects initialization for non-payable orders', async () => {
    ordersService.findByOrderNumberForUser.mockResolvedValue({
      id: orderId,
      orderNumber,
      userId,
      status: OrderStatus.PROCESSING,
    });

    await expect(
      service.initializePayment(userId, orderNumber),
    ).rejects.toBeInstanceOf(OrderNotPayableException);
  });

  it('returns paid status for settled payments', async () => {
    paymentsRepository.findOne.mockResolvedValue({
      ...payment,
      status: PaymentStatus.SUCCESSFUL,
      order: {
        ...payment.order,
        status: OrderStatus.PROCESSING,
      },
    });

    const status = await service.getPaymentStatus(userId, reference);

    expect(status.status).toBe('paid');
    expect(status.orderNumber).toBe(orderNumber);
    expect(paystackClient.verifyTransaction).not.toHaveBeenCalled();
    expect(
      inventoryService.secureInventoryForOrderSettlement,
    ).not.toHaveBeenCalled();
  });

  it('settles successful Paystack verification once after inventory is secured', async () => {
    paystackClient.verifyTransaction.mockResolvedValue(verifiedSuccess);

    await service.getPaymentStatus(userId, reference);

    expect(
      inventoryService.secureInventoryForOrderSettlement,
    ).toHaveBeenCalledWith(transactionManager, orderId);
    expect(ordersService.markPaidAndProcessing).toHaveBeenCalledWith(
      transactionManager,
      orderId,
      'Payment confirmed via Paystack',
    );
    expect(cartService.clearUserCartInTransaction).toHaveBeenCalledWith(
      transactionManager,
      userId,
    );
    expect(cartService.invalidateUserCartCache).toHaveBeenCalledWith(userId);
    expect(transactionManager.save).toHaveBeenCalledWith(
      Payment,
      expect.objectContaining({ status: PaymentStatus.SUCCESSFUL }),
    );
  });

  it('secures inventory before marking payment successful', async () => {
    paystackClient.verifyTransaction.mockResolvedValue(verifiedSuccess);

    const callOrder: string[] = [];
    inventoryService.secureInventoryForOrderSettlement.mockImplementation(
      async () => {
        callOrder.push('inventory');
      },
    );
    transactionManager.save.mockImplementation(async (entity, value) => {
      if (entity === Payment) {
        callOrder.push('payment');
      }

      return value;
    });

    await service.getPaymentStatus(userId, reference);

    expect(callOrder).toEqual(['inventory', 'payment']);
  });

  it('leaves payment pending when inventory is unavailable after Paystack success', async () => {
    paystackClient.verifyTransaction.mockResolvedValue(verifiedSuccess);
    inventoryService.secureInventoryForOrderSettlement.mockRejectedValue(
      new InsufficientStockException(variantId),
    );

    await expect(
      service.getPaymentStatus(userId, reference),
    ).rejects.toBeInstanceOf(PaymentSettlementInventoryException);

    expect(ordersService.markPaidAndProcessing).not.toHaveBeenCalled();
    expect(cartService.clearUserCartInTransaction).not.toHaveBeenCalled();
    expect(cartService.invalidateUserCartCache).not.toHaveBeenCalled();
    expect(transactionManager.save).not.toHaveBeenCalled();
  });

  it('does not repeat settlement for duplicate callback polling', async () => {
    paystackClient.verifyTransaction.mockResolvedValue(verifiedSuccess);

    await service.getPaymentStatus(userId, reference);

    paymentsRepository.findOne.mockImplementation(async (options) => {
      if (options?.where?.reference === reference) {
        return {
          ...payment,
          status: PaymentStatus.SUCCESSFUL,
          order: { ...payment.order, status: OrderStatus.PROCESSING },
        };
      }

      return null;
    });

    await service.getPaymentStatus(userId, reference);

    expect(
      inventoryService.secureInventoryForOrderSettlement,
    ).toHaveBeenCalledTimes(1);
    expect(cartService.clearUserCartInTransaction).toHaveBeenCalledTimes(1);
  });

  it('deduplicates webhook delivery by event id', async () => {
    redis.exists.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    paystackClient.verifyTransaction.mockResolvedValue(verifiedSuccess);

    const webhookEvent = {
      event: 'charge.success',
      data: {
        id: 999,
        reference,
        status: 'success',
      },
    };

    await service.handlePaystackWebhook(
      Buffer.from('{}'),
      'valid-signature',
      webhookEvent as never,
    );

    await service.handlePaystackWebhook(
      Buffer.from('{}'),
      'valid-signature',
      webhookEvent as never,
    );

    expect(paystackClient.verifyTransaction).toHaveBeenCalledTimes(1);
    expect(
      inventoryService.secureInventoryForOrderSettlement,
    ).toHaveBeenCalledTimes(1);
  });

  it('rejects verification when the amount does not match', async () => {
    paystackClient.verifyTransaction.mockResolvedValue({
      id: 12345,
      status: 'success',
      reference,
      amount: toKobo(14000),
      currency: Currency.NGN,
    });

    await expect(service.getPaymentStatus(userId, reference)).rejects.toThrow(
      'Payment amount mismatch.',
    );
  });

  it('throws when payment is not found for another user', async () => {
    paymentsRepository.findOne.mockResolvedValue(null);

    await expect(
      service.getPaymentStatus(
        '99999999-9999-9999-9999-999999999999',
        reference,
      ),
    ).rejects.toBeInstanceOf(PaymentNotFoundException);
  });

  it('keeps payment pending and logs deferred verification failures at warn level', async () => {
    paystackClient.verifyTransaction.mockRejectedValue(
      new Error('Paystack timeout'),
    );

    const status = await service.getPaymentStatus(userId, reference);

    expect(status.status).toBe('pending');
    expect(ordersService.markPaidAndProcessing).not.toHaveBeenCalled();
    expect(cartService.clearUserCartInTransaction).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      'Deferred payment verification for NSHPAY-TEST1234 (Error): Paystack timeout',
    );
  });

  it('does not settle when Paystack returns a non-success status', async () => {
    paystackClient.verifyTransaction.mockResolvedValue({
      ...verifiedSuccess,
      status: 'failed',
    });

    const status = await service.getPaymentStatus(userId, reference);

    expect(status.status).toBe('pending');
    expect(
      inventoryService.secureInventoryForOrderSettlement,
    ).not.toHaveBeenCalled();
    expect(ordersService.markPaidAndProcessing).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      'Paystack verification returned non-success status for NSHPAY-TEST1234: status=failed',
    );
  });

  it('logs only a truncated payment reference for long references', async () => {
    const longReference = 'NSHPAY-MTWQ4X2V-9P6NABCDEFGH';

    paymentsRepository.findOne.mockImplementation(async (options) => {
      if (options?.where?.reference === longReference) {
        return {
          ...payment,
          reference: longReference,
          order: payment.order,
        };
      }

      return null;
    });

    paystackClient.verifyTransaction.mockRejectedValue(
      new Error('Paystack timeout'),
    );

    await service.getPaymentStatus(userId, longReference);

    expect(warnSpy).toHaveBeenCalledWith(
      'Deferred payment verification for NSHPAY-MTWQ4X2V-9P6N… (Error): Paystack timeout',
    );
  });
});
