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
import { Role } from '../../common/enums/role.enum';
import { OrderStatus } from '../../common/enums/order.enum';
import { Currency } from '../../common/enums/payment.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';

describe('CheckoutController', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const addressId = '22222222-2222-4222-8222-222222222222';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let checkoutService: jest.Mocked<Pick<CheckoutService, 'submitCheckout'>>;

  const checkoutResult = {
    orderNumber: 'NSH-TEST1234',
    paymentReference: 'NSHPAY-TEST1234',
    status: OrderStatus.PENDING,
    subtotal: '15000.00',
    shipping: '0.00',
    total: '15000.00',
    currency: Currency.NGN,
  };

  const signAccessToken = () =>
    sign(
      {
        sub: userId,
        email: 'ada@example.com',
        role: Role.CUSTOMER,
        type: 'access',
      },
      accessSecret,
      { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
    );

  async function createApp() {
    checkoutService = {
      submitCheckout: jest.fn().mockResolvedValue(checkoutResult),
    };

    const usersLookup: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockResolvedValue({
        id: userId,
        email: 'ada@example.com',
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt', session: false }),
        JwtModule.register({
          secret: accessSecret,
          signOptions: { expiresIn: '15m' },
        }),
      ],
      controllers: [CheckoutController],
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
        { provide: CheckoutService, useValue: checkoutService },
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

  it('rejects unauthenticated checkout', async () => {
    await request(app.getHttpServer())
      .post('/v1/checkout')
      .send({ addressId })
      .expect(401);
  });

  it('submits checkout for authenticated users', async () => {
    const response = await request(app.getHttpServer())
      .post('/v1/checkout')
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .set('Idempotency-Key', 'checkout-key-1')
      .send({ addressId })
      .expect(201);

    expect(response.body.data).toEqual(checkoutResult);
    expect(checkoutService.submitCheckout).toHaveBeenCalledWith(
      userId,
      { addressId },
      'checkout-key-1',
    );
  });
});
