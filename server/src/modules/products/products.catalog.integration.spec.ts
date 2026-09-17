import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('Products catalog API (Phase 2.2.12.2)', () => {
  let app: INestApplication;
  let productsService: jest.Mocked<
    Pick<ProductsService, 'list' | 'listFeatured' | 'findBySlug'>
  >;

  beforeEach(async () => {
    productsService = {
      list: jest.fn().mockResolvedValue({
        items: [],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      listFeatured: jest.fn().mockResolvedValue([]),
      findBySlug: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: productsService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('returns empty catalog without error', async () => {
    const response = await request(app.getHttpServer())
      .get('/products')
      .expect(200);

    expect(response.body.data.items).toEqual([]);
    expect(response.body.data.meta.totalItems).toBe(0);
  });

  it('rejects unknown sort fields', async () => {
    await request(app.getHttpServer())
      .get('/products')
      .query({ sortBy: 'sellerId' })
      .expect(400);
  });

  it('routes featured before slug lookup', async () => {
    await request(app.getHttpServer()).get('/products/featured').expect(200);

    expect(productsService.listFeatured).toHaveBeenCalled();
    expect(productsService.findBySlug).not.toHaveBeenCalled();
  });

  it('rejects page sizes above the catalog maximum', async () => {
    await request(app.getHttpServer())
      .get('/products')
      .query({ limit: 101 })
      .expect(400);
  });

  it('rejects invalid gender filters', async () => {
    await request(app.getHttpServer())
      .get('/products')
      .query({ gender: 'invalid' })
      .expect(400);
  });
});
