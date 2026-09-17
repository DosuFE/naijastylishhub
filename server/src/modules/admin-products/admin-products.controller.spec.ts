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
import { ProductStatus } from '../../common/enums/product.enum';
import { Role } from '../../common/enums/role.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { AdminProductsController } from './admin-products.controller';
import { AdminProductsService } from './admin-products.service';

describe('AdminProductsController', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const adminId = '11111111-1111-1111-1111-111111111111';
  const superAdminId = '55555555-5555-5555-5555-555555555555';
  const customerId = '22222222-2222-2222-2222-222222222222';
  const designerId = '33333333-3333-3333-3333-333333333333';
  const productId = '44444444-4444-4444-4444-444444444444';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let adminProducts: jest.Mocked<
    Pick<
      AdminProductsService,
      | 'list'
      | 'findById'
      | 'create'
      | 'update'
      | 'remove'
      | 'publish'
      | 'unpublish'
    >
  >;

  const detail = {
    id: productId,
    name: 'Test listing',
    slug: 'test-listing',
    sku: null,
    status: ProductStatus.DRAFT,
    basePrice: '1000.00',
    discountPrice: null,
    currency: 'NGN',
    category: null,
    brand: null,
    designer: null,
    seller: null,
    totalStock: 0,
    reservedStock: 0,
    primaryImageUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publishedAt: null,
    shortDescription: null,
    description: null,
    availableSizes: [],
    availableColors: [],
    tags: [],
    images: [],
    variants: [],
  };

  const signAccessToken = (sub: string, role: Role) =>
    sign(
      {
        sub,
        email: 'user@example.com',
        role,
        type: 'access',
      },
      accessSecret,
      { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
    );

  async function createApp() {
    adminProducts = {
      list: jest.fn().mockResolvedValue({
        items: [detail],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      findById: jest.fn().mockResolvedValue(detail),
      create: jest.fn().mockResolvedValue(detail),
      update: jest.fn().mockResolvedValue(detail),
      remove: jest.fn().mockResolvedValue(undefined),
      publish: jest
        .fn()
        .mockResolvedValue({ ...detail, status: ProductStatus.ACTIVE }),
      unpublish: jest.fn().mockResolvedValue(detail),
    };

    const usersLookup: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockImplementation(async (id: string) => ({
        id,
        email: 'user@example.com',
        role:
          id === adminId
            ? Role.ADMIN
            : id === superAdminId
              ? Role.SUPER_ADMIN
              : id === designerId
                ? Role.DESIGNER
                : Role.CUSTOMER,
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
      controllers: [AdminProductsController],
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
          useValue: { isTokenRevoked: jest.fn().mockResolvedValue(false) },
        },
        { provide: UsersService, useValue: usersLookup },
        { provide: AdminProductsService, useValue: adminProducts },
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

  it('rejects unauthenticated list', async () => {
    await request(app.getHttpServer()).get('/v1/admin/products').expect(401);
  });

  it('rejects customer list', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/products')
      .set(
        'Authorization',
        `Bearer ${signAccessToken(customerId, Role.CUSTOMER)}`,
      )
      .expect(403);
  });

  it('rejects designer list', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/products')
      .set(
        'Authorization',
        `Bearer ${signAccessToken(designerId, Role.DESIGNER)}`,
      )
      .expect(403);
  });

  it('lists products for admin', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/admin/products?page=1&limit=20')
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .expect(200);

    expect(response.body.data.items[0].id).toBe(productId);
    expect(adminProducts.list).toHaveBeenCalled();
  });

  it('lists products for super_admin', async () => {
    await request(app.getHttpServer())
      .get('/v1/admin/products')
      .set(
        'Authorization',
        `Bearer ${signAccessToken(superAdminId, Role.SUPER_ADMIN)}`,
      )
      .expect(200);
  });

  it('returns product detail', async () => {
    await request(app.getHttpServer())
      .get(`/v1/admin/products/${productId}`)
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .expect(200);

    expect(adminProducts.findById).toHaveBeenCalledWith(productId);
  });

  it('validates create DTO', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/products')
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .send({ name: 'x' })
      .expect(400);
  });

  it('publishes via admin route', async () => {
    await request(app.getHttpServer())
      .post(`/v1/admin/products/${productId}/publish`)
      .set('Authorization', `Bearer ${signAccessToken(adminId, Role.ADMIN)}`)
      .expect(200);

    expect(adminProducts.publish).toHaveBeenCalledWith(productId);
  });
});
