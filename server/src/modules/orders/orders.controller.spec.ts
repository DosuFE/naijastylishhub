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
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

describe('OrdersController', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '99999999-9999-9999-9999-999999999999';
  const orderNumber = 'NSH-TEST1234';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let ordersService: jest.Mocked<
    Pick<OrdersService, 'listForUser' | 'getDetailForUser'>
  >;

  const orderSummary = {
    orderNumber,
    status: OrderStatus.PROCESSING,
    paymentStatus: PaymentStatus.SUCCESSFUL,
    total: '15000.00',
    currency: Currency.NGN,
    itemCount: 2,
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:05:00.000Z',
  };

  const signAccessToken = (sub = userId, role = Role.CUSTOMER) =>
    sign(
      {
        sub,
        email: 'ada@example.com',
        role,
        type: 'access',
      },
      accessSecret,
      { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
    );

  async function createApp() {
    ordersService = {
      listForUser: jest.fn().mockResolvedValue({
        items: [orderSummary],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      getDetailForUser: jest.fn().mockResolvedValue({
        ...orderSummary,
        subtotal: '15000.00',
        shipping: '0.00',
        paidAt: '2026-03-01T10:05:00.000Z',
        processingAt: '2026-03-01T10:05:00.000Z',
        shippedAt: null,
        deliveredAt: null,
        shippingAddress: {
          recipientName: 'Ada Okafor',
          phone: '+2348012345678',
          addressLine1: '12 Marina Road',
          city: 'Lagos',
          state: 'Lagos',
          country: 'NG',
        },
        items: [],
        statusHistory: [],
      }),
    };

    const usersLookup: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockImplementation(async (id: string) => ({
        id,
        email: 'ada@example.com',
        role: id === userId ? Role.CUSTOMER : Role.CUSTOMER,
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
      controllers: [OrdersController],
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

  it('rejects unauthenticated order list', async () => {
    await request(app.getHttpServer()).get('/v1/orders').expect(401);
  });

  it('lists orders for the authenticated customer', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/orders')
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .expect(200);

    expect(response.body.data.items).toEqual([orderSummary]);
    expect(ordersService.listForUser).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ page: 1, limit: 20 }),
    );
  });

  it('returns order detail for the authenticated owner', async () => {
    const response = await request(app.getHttpServer())
      .get(`/v1/orders/${orderNumber}`)
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .expect(200);

    expect(response.body.data.orderNumber).toBe(orderNumber);
    expect(ordersService.getDetailForUser).toHaveBeenCalledWith(
      orderNumber,
      userId,
    );
  });

  it('scopes order detail lookup to the authenticated user', async () => {
    ordersService.getDetailForUser.mockRejectedValueOnce({
      statusCode: 404,
      message: 'Order not found',
    });

    await request(app.getHttpServer())
      .get(`/v1/orders/${orderNumber}`)
      .set('Authorization', `Bearer ${signAccessToken(otherUserId)}`)
      .expect(404);

    expect(ordersService.getDetailForUser).toHaveBeenCalledWith(
      orderNumber,
      otherUserId,
    );
  });
});
