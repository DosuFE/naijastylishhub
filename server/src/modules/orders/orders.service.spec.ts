/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
import { OrderStatus } from '../../common/enums/order.enum';
import { InvalidOrderStatusTransitionException } from './exceptions/order.exceptions';
import { OrdersService } from './orders.service';

describe('OrdersService.updateStatusForAdmin', () => {
  const actor = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'admin@example.com',
    role: 'admin',
  } as never;

  const orderNumber = 'NSH-TEST1234';

  let service: OrdersService;
  let transactionManager: {
    findOne: jest.Mock;
    save: jest.Mock;
    create: jest.Mock;
  };
  let dataSource: { transaction: jest.Mock };
  let ordersRepository: { findOne: jest.Mock };
  let paymentsRepository: { find: jest.Mock };

  const lockedOrder = {
    id: '22222222-2222-2222-2222-222222222222',
    orderNumber,
    status: OrderStatus.PROCESSING,
    user: {
      firstName: 'Ada',
      lastName: 'Okafor',
      email: 'ada@example.com',
      phone: '+2348012345678',
    },
    items: [],
    statusHistory: [],
    payments: [],
    subtotal: 15000,
    shippingFee: 0,
    grandTotal: 15000,
    currency: 'NGN',
    shippingAddress: {
      recipientName: 'Ada Okafor',
      phone: '+2348012345678',
      addressLine1: '12 Marina Road',
      city: 'Lagos',
      state: 'Lagos',
      country: 'NG',
    },
    createdAt: new Date('2026-03-01T10:00:00.000Z'),
    updatedAt: new Date('2026-03-01T10:05:00.000Z'),
    paidAt: new Date('2026-03-01T10:05:00.000Z'),
    processingAt: new Date('2026-03-01T10:05:00.000Z'),
    shippedAt: null,
    deliveredAt: null,
    internalNote: null,
  };

  beforeEach(() => {
    transactionManager = {
      findOne: jest.fn().mockResolvedValue({ ...lockedOrder }),
      save: jest.fn((_entity, value) => Promise.resolve(value)),
      create: jest.fn((_entity, payload) => payload),
    };

    dataSource = {
      transaction: jest.fn((callback) => callback(transactionManager)),
    };

    ordersRepository = {
      findOne: jest.fn().mockResolvedValue({ ...lockedOrder }),
    };

    paymentsRepository = {
      find: jest.fn().mockResolvedValue([]),
    };

    service = new OrdersService(
      ordersRepository as never,
      paymentsRepository as never,
      dataSource as never,
    );
  });

  it('creates history for valid status transitions', async () => {
    await service.updateStatusForAdmin(actor, orderNumber, {
      status: OrderStatus.SHIPPED,
      note: 'Shipped with DHL',
    });

    expect(transactionManager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        status: OrderStatus.SHIPPED,
      }),
    );
    expect(transactionManager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        fromStatus: OrderStatus.PROCESSING,
        toStatus: OrderStatus.SHIPPED,
        changedById: actor.id,
        note: 'Shipped with DHL',
      }),
    );
  });

  it('rejects invalid status transitions', async () => {
    await expect(
      service.updateStatusForAdmin(actor, orderNumber, {
        status: OrderStatus.DELIVERED,
      }),
    ).rejects.toBeInstanceOf(InvalidOrderStatusTransitionException);

    expect(transactionManager.save).not.toHaveBeenCalled();
  });

  it('treats same-status updates as safe no-ops', async () => {
    await service.updateStatusForAdmin(actor, orderNumber, {
      status: OrderStatus.PROCESSING,
    });

    expect(transactionManager.save).not.toHaveBeenCalled();
  });
});
