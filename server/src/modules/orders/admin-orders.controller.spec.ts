/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/require-await */
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { OrderStatus } from '../../common/enums/order.enum';
import { Currency, PaymentStatus } from '../../common/enums/payment.enum';
import { Role } from '../../common/enums/role.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { AdminOrdersController } from './admin-orders.controller';
import { OrdersService } from './orders.service';

describe('AdminOrdersController', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const adminId = '11111111-1111-1111-1111-111111111111';
  const customerId = '22222222-2222-2222-2222-222222222222';
  const orderNumber = 'NSH-TEST1234';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let ordersService: jest.Mocked<
    Pick<
      OrdersService,
      'listForAdmin' | 'getDetailForAdmin' | 'updateStatusForAdmin'
    >
  >;

  const adminOrderDetail = {
    orderNumber,
    status: OrderStatus.PROCESSING,
    paymentStatus: PaymentStatus.SUCCESSFUL,
    paymentReference: 'NSHPAY-TEST1234',
    total: '15000.00',
    currency: Currency.NGN,
    customer: {
      firstName: 'Ada',
      lastName: 'Okafor',
      email: 'ada@example.com',
      phone: '+2348012345678',
    },
    items: [],
    statusHistory: [],
    internalNote: null,
  };

  const signAccessToken = (sub: string, role: Role) =>
    sign(
      {
        sub,
        email: role === Role.CUSTOMER ? 'ada@example.com' : 'admin@example.com',
        role,
        type: 'access',
      },
      accessSecret,
      { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
    );

  async function createApp() {
    ordersService = {
      listForAdmin: jest.fn().mockResolvedValue({
        items: [adminOrderDetail],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      getDetailForAdmin: jest.fn().mockResolvedValue(adminOrderDetail),
      updateStatusForAdmin: jest.fn().mockResolvedValue({
        ...adminOrderDetail,
        status: OrderStatus.SHIPPED,
      }),
    };

    const usersLookup: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockImplementation(async (id: string) => ({
        id,
        email: id === adminId ? 'admin@example.com' : 'ada@example.com',
        role: id === adminId ? Role.ADMIN : Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt', session: false }),
        JwtModule.register({
          secret: accessSecret,
          signOptions: { expiresIn: '15m' },
        }),
      ],
      controllers: [AdminOrdersController],
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': accessSecret,
                'jwt.issuer': issuer,
                'jwt.audience': audience,
              };

              return values[key];
            }),
          },
        },
        {
          provide: SessionsService,
          useValue: {
            isTokenRevoked: jest.fn().mockResolvedValue(false),
          },
        },
        { provide: UsersService, useValue: usersLookup },
        { provide: OrdersService, useValue: ordersService },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    const nestApp = module.createNestApplication();
    nestApp.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    nestApp.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await nestApp.init();

    return { app: nestApp };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects unauthenticated admin order list', async () => {
    await request(app.getHttpServer()).get('/v1/admin/orders').expect(401);
  });

  it('rejects customer access to admin order list', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/orders')
      .set(
        'Authorization',
        `Bearer ${signAccessToken(customerId, Role.CUSTOMER)}`,
      )
      .expect(403);
  });

  it('lists orders for admin users', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/admin/orders')
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .expect(200);

    expect(response.body.data.items[0].orderNumber).toBe(orderNumber);
    expect(ordersService.listForAdmin).toHaveBeenCalled();
  });

  it('returns admin order detail', async () => {
    await request(app.getHttpServer())
      .get(`/v1/admin/orders/${orderNumber}`)
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .expect(200);

    expect(ordersService.getDetailForAdmin).toHaveBeenCalledWith(orderNumber);
  });

  it('updates order status for admin users', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/v1/admin/orders/${orderNumber}/status`)
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .send({ status: OrderStatus.SHIPPED, note: 'Shipped with DHL' })
      .expect(200);

    expect(response.body.data.status).toBe(OrderStatus.SHIPPED);
    expect(ordersService.updateStatusForAdmin).toHaveBeenCalledWith(
      expect.objectContaining({ id: adminId }),
      orderNumber,
      { status: OrderStatus.SHIPPED, note: 'Shipped with DHL' },
    );
  });

  it('rejects customer status updates', async () => {
    await request(app.getHttpServer())
      .patch(`/v1/admin/orders/${orderNumber}/status`)
      .set(
        'Authorization',
        `Bearer ${signAccessToken(customerId, Role.CUSTOMER)}`,
      )
      .send({ status: OrderStatus.SHIPPED })
      .expect(403);
  });
});
