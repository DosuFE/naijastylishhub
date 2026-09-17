import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { RedisModule } from '../../infrastructure/redis/redis.module';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { StorageModule } from '../../infrastructure/storage/storage.module';
import { Brand } from '../brands/entities/brand.entity';
import { Category } from '../categories/entities/category.entity';
import { DesignersService } from '../designers/designers.service';
import { Designer } from '../designers/entities/designer.entity';
import { StorePlan } from '../designers/entities/store-plan.entity';
import { StoreSubscription } from '../designers/entities/store-subscription.entity';
import { UploadsService } from '../uploads/uploads.service';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductsModule } from './products.module';
import { SellerProductsService } from './seller-products.service';

const repositoryMock = {};

@Global()
@Module({
  providers: [
    {
      provide: DataSource,
      useValue: {
        transaction: jest.fn(),
      },
    },
  ],
  exports: [DataSource],
})
class TestDataSourceModule {}

/**
 * Proves ProductsModule imports resolve SellerProductsService's cross-module
 * dependencies at Nest bootstrap time — not just TypeScript compile time.
 */
describe('ProductsModule dependency wiring (Phase 2.2.12.5.3 regression)', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [
            () => ({
              storage: {
                driver: 'local',
                localDir: 'uploads',
                image: {
                  maxPerRequest: 10,
                  maxFileSizeBytes: 5_000_000,
                  maxDimension: 2000,
                  outputQuality: 82,
                  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
                },
              },
              redis: { url: 'redis://127.0.0.1:6379' },
            }),
          ],
        }),
        StorageModule,
        RedisModule,
        TestDataSourceModule,
        ProductsModule,
      ],
    })
      .overrideProvider(RedisService)
      .useValue({
        getJson: jest.fn(),
        setJson: jest.fn(),
        delete: jest.fn(),
        ping: jest.fn().mockResolvedValue(true),
      })
      .overrideProvider(getRepositoryToken(Product))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(ProductImage))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(ProductVariant))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(Category))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(Brand))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(Designer))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(StorePlan))
      .useValue(repositoryMock)
      .overrideProvider(getRepositoryToken(StoreSubscription))
      .useValue(repositoryMock)
      .compile();
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('compiles ProductsModule without UnknownDependenciesException', () => {
    expect(moduleRef).toBeDefined();
  });

  it('resolves SellerProductsService with DesignersService from DesignersModule', () => {
    const sellerProducts = moduleRef.get(SellerProductsService);
    const designers = moduleRef.get(DesignersService);

    expect(sellerProducts).toBeInstanceOf(SellerProductsService);
    expect(designers).toBeInstanceOf(DesignersService);
  });

  it('resolves UploadsService for SellerProductsService without mocking it away', () => {
    const sellerProducts = moduleRef.get(SellerProductsService);
    const uploads = moduleRef.get(UploadsService);

    expect(sellerProducts).toBeInstanceOf(SellerProductsService);
    expect(uploads).toBeInstanceOf(UploadsService);
  });
});
