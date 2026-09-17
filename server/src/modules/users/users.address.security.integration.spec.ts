import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../common/enums/role.enum';
import { AddressType } from '../../common/enums/user.enum';
import { AuditLogService } from '../audit/audit-log.service';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';
import { User } from './entities/user.entity';
import { AddressRepository } from './repositories/address.repository';
import { UsersService } from './users.service';

/**
 * Phase 2.2.10.5 — HTTP mass-assignment and IDOR regressions with real AddressesService.
 */
describe('Users Address API — security (Phase 2.2.10.5)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const foreignAddressId = '99999999-9999-9999-9999-999999999999';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let addressRepository: jest.Mocked<
    Pick<
      AddressRepository,
      | 'findAllByUserId'
      | 'findByIdForUser'
      | 'countByUserAndType'
      | 'hasDefaultForType'
      | 'findMostRecentByUserAndType'
      | 'create'
      | 'updateForUser'
      | 'softDeleteForUser'
      | 'clearDefaultForType'
      | 'setDefaultForUser'
    >
  >;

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
    addressRepository = {
      findAllByUserId: jest.fn().mockResolvedValue([]),
      findByIdForUser: jest.fn().mockResolvedValue(null),
      countByUserAndType: jest.fn(),
      hasDefaultForType: jest.fn().mockResolvedValue(false),
      findMostRecentByUserAndType: jest.fn(),
      create: jest.fn().mockImplementation(async (input) => ({
        id: '33333333-3333-3333-3333-333333333333',
        ...input,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      })),
      updateForUser: jest.fn(),
      softDeleteForUser: jest.fn(),
      clearDefaultForType: jest.fn(),
      setDefaultForUser: jest.fn(),
    };

    const auditLogService = {
      recordAfterMutation: jest.fn(async (write: () => Promise<unknown>) =>
        write(),
      ),
      recordAddressCreated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressUpdated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressDeleted: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    const dataSource = {
      transaction: jest.fn(async (callback) => callback({})),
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
        AddressesService,
        { provide: AddressRepository, useValue: addressRepository },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: DataSource, useValue: dataSource },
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
          provide: UsersService,
          useValue: {
            findById: jest.fn().mockResolvedValue({
              id: userId,
              email: 'ada@example.com',
              role: Role.CUSTOMER,
              isActive: true,
              isBlocked: false,
              tokensInvalidBefore: null,
            }),
          },
        },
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

  it('returns 404 for foreign address IDOR through real AddressesService', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .get(`/users/me/addresses/${foreignAddressId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });

  it('rejects id injection on PATCH with 400', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .patch(`/users/me/addresses/${foreignAddressId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ id: '22222222-2222-2222-2222-222222222222', city: 'Ikeja' })
      .expect(400);
  });

  it('rejects userId injection on PATCH with 400', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .patch(`/users/me/addresses/${foreignAddressId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: '22222222-2222-2222-2222-222222222222', city: 'Ikeja' })
      .expect(400);
  });

  it('rejects createdAt injection on POST with 400', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .post('/users/me/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        createdAt: '2020-01-01T00:00:00.000Z',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        phone: '08031234567',
        addressLine1: '12 Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
      })
      .expect(400);

    expect(addressRepository.create).not.toHaveBeenCalled();
  });

  it('rejects role injection on POST with 400', async () => {
    const token = signAccessToken();

    await request(app.getHttpServer())
      .post('/users/me/addresses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        role: Role.ADMIN,
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        phone: '08031234567',
        addressLine1: '12 Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
      })
      .expect(400);
  });

  it('scopes create mutations to the JWT subject', async () => {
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

    expect(addressRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId }),
      expect.anything(),
    );
  });
});
