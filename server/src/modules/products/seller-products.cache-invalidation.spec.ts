import { UnprocessableEntityException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import {
  ProductFulfilmentType,
  ProductStatus,
} from '../../common/enums/product.enum';
import { DesignersService } from '../designers/designers.service';
import { UploadsService } from '../uploads/uploads.service';
import { Category } from '../categories/entities/category.entity';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductListCacheService } from './product-list-cache.service';
import { SellerProductsService } from './seller-products.service';

describe('SellerProductsService product list cache invalidation (HP-8.3)', () => {
  let service: SellerProductsService;
  let productListCache: { invalidate: jest.Mock };
  let products: {
    findOne: jest.Mock;
    update: jest.Mock;
    count: jest.Mock;
  };
  let images: {
    find: jest.Mock;
    save: jest.Mock;
    count: jest.Mock;
  };
  let dataSource: { transaction: jest.Mock };

  const userId = '11111111-1111-1111-1111-111111111111';
  const productId = '33333333-3333-3333-3333-333333333333';

  const activeProduct = {
    id: productId,
    sellerId: userId,
    status: ProductStatus.ACTIVE,
    images: [{ id: 'image-1' }],
    variants: [{ id: 'variant-1', stock: 5 }],
    description: 'Hand-finished agbada',
    basePrice: 120000,
    fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
    totalStock: 5,
    productionDays: 0,
  } as unknown as Product;

  const draftProduct = {
    ...activeProduct,
    status: ProductStatus.DRAFT,
  } as unknown as Product;

  beforeEach(async () => {
    productListCache = {
      invalidate: jest.fn().mockResolvedValue(undefined),
    };

    products = {
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue(undefined),
      count: jest.fn().mockResolvedValue(0),
    };

    images = {
      find: jest.fn(),
      save: jest.fn().mockResolvedValue(undefined),
      count: jest.fn().mockResolvedValue(1),
    };

    dataSource = {
      transaction: jest.fn(async (callback) =>
        callback({
          update: jest.fn().mockResolvedValue(undefined),
          increment: jest.fn().mockResolvedValue(undefined),
          delete: jest.fn().mockResolvedValue(undefined),
          save: jest.fn().mockResolvedValue(undefined),
        }),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellerProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(ProductImage), useValue: images },
        { provide: getRepositoryToken(Category), useValue: {} },
        {
          provide: DesignersService,
          useValue: {
            requireStorefront: jest
              .fn()
              .mockResolvedValue({ id: 'designer-1' }),
            getSpace: jest.fn().mockResolvedValue({
              listingLimit: 10,
              maxImagesPerListing: 10,
            }),
            requirePaidSpace: jest
              .fn()
              .mockReturnValue({ id: 'subscription-1' }),
          },
        },
        {
          provide: UploadsService,
          useValue: {
            uploadImages: jest.fn(),
            discard: jest.fn(),
          },
        },
        { provide: DataSource, useValue: dataSource },
        { provide: ProductListCacheService, useValue: productListCache },
      ],
    }).compile();

    service = module.get(SellerProductsService);
  });

  it('invalidates after unpublish succeeds', async () => {
    products.findOne.mockResolvedValue(activeProduct);

    await service.unpublish(userId, productId);

    expect(productListCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('invalidates after publish succeeds', async () => {
    products.findOne.mockResolvedValue(draftProduct);

    await service.publish(userId, productId);

    expect(productListCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('does not invalidate when publish fails validation', async () => {
    products.findOne.mockResolvedValue({
      ...draftProduct,
      images: [],
    });

    await expect(service.publish(userId, productId)).rejects.toThrow(
      UnprocessableEntityException,
    );

    expect(productListCache.invalidate).not.toHaveBeenCalled();
  });

  it('invalidates after setPrimaryImage on an active listing', async () => {
    products.findOne.mockResolvedValue(activeProduct);
    images.find.mockResolvedValue([
      { id: 'image-1', isPrimary: true },
      { id: 'image-2', isPrimary: false },
    ]);

    await service.setPrimaryImage(userId, productId, 'image-2');

    expect(productListCache.invalidate).toHaveBeenCalledTimes(1);
  });

  it('does not invalidate setPrimaryImage for draft listings', async () => {
    products.findOne.mockResolvedValue(draftProduct);
    images.find.mockResolvedValue([{ id: 'image-1', isPrimary: true }]);

    await service.setPrimaryImage(userId, productId, 'image-1');

    expect(productListCache.invalidate).not.toHaveBeenCalled();
  });
});
