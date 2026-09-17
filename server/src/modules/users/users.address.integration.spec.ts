import {
  BadRequestException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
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
import { AddressType } from '../../common/enums/user.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { User } from './entities/user.entity';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';
import { AddressResponse } from './types/address-response.type';
import { UsersService } from './users.service';

describe('Users Address API (Phase 2.2.10.2)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const addressId = '33333333-3333-3333-3333-333333333333';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let addressesService: jest.Mocked<
    Pick<
      AddressesService,
      | 'listAddresses'
      | 'getAddress'
      | 'createAddress'
      | 'updateAddress'
      | 'deleteAddress'
      | 'setDefaultAddress'
    >
  >;

  const address: AddressResponse = {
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
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-06-01T00:00:00.000Z'),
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
    addressesService = {
      listAddresses: jest.fn().mockResolvedValue([address]),
      getAddress: jest.fn().mockResolvedValue(address),
      createAddress: jest.fn().mockResolvedValue(address),
      updateAddress: jest.fn().mockResolvedValue({ ...address, city: 'Ikeja' }),
      deleteAddress: jest.fn().mockResolvedValue(undefined),
      setDefaultAddress: jest.fn().mockResolvedValue(address),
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
      controllers: [AddressesController],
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
        { provide: AddressesService, useValue: addressesService },
        { provide: UsersService, useValue: usersLookup },
        {
          provide: SessionsService,
          useValue: { getSession: jest.fn() },
        },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    const nestApp = module.createNestApplication();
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

  it('returns 401 for GET /users/me/addresses without JWT', async () => {
    await request(app.getHttpServer()).get('/users/me/addresses').expect(401);
  });

  it('lists addresses for the authenticated user', async () => {
    const token = signAccessToken();

    const response = await request(app.getHttpServer())
      .get('/users/me/addresses')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toHaveLength(1);
    expect(addressesService.listAddresses).toHaveBeenCalledWith(userId);
  });

  it('creates an address for the authenticated user', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .post('/users/me/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        phone: '08031234567',
        addressLine1: '12 Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
      })
      .expect(201);

    expect(addressesService.createAddress).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      expect.objectContaining({ recipientName: 'Ada Okafor' }),
      expect.any(Object),
    );
  });

  it('returns 404 for a foreign address id via the service boundary', async () => {
    const token = signAccessToken();

    addressesService.getAddress.mockRejectedValueOnce(
      new NotFoundException('Address not found'),
    );

    await request(app.getHttpServer())
      .get(`/users/me/addresses/${addressId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('rejects userId injection with 400', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .post('/users/me/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        userId: '22222222-2222-2222-2222-222222222222',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        phone: '08031234567',
        addressLine1: '12 Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
      })
      .expect(400);

    expect(addressesService.createAddress).not.toHaveBeenCalled();
  });

  it('updates an owned address via PATCH /users/me/addresses/:addressId', async () => {
    const token = signAccessToken();

    const response = await request(app.getHttpServer())
      .patch(`/users/me/addresses/${addressId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ city: 'Ikeja' })
      .expect(200);

    expect(response.body.data.city).toBe('Ikeja');
    expect(addressesService.updateAddress).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      addressId,
      { city: 'Ikeja' },
      expect.any(Object),
    );
  });

  it('deletes an owned address', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .delete(`/users/me/addresses/${addressId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(addressesService.deleteAddress).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      addressId,
      expect.any(Object),
    );
  });

  it('sets the default address via PATCH /users/me/addresses/:addressId/default', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .patch(`/users/me/addresses/${addressId}/default`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(addressesService.setDefaultAddress).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      addressId,
      expect.any(Object),
    );
  });

  it('rejects an empty PATCH body with 400', async () => {
    const token = signAccessToken();

    addressesService.updateAddress.mockRejectedValueOnce(
      new BadRequestException('At least one address field must be provided'),
    );

    await request(app.getHttpServer())
      .patch(`/users/me/addresses/${addressId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);
  });
});
