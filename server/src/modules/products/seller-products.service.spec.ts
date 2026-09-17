import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ProductStatus } from '../../common/enums/product.enum';
import { DesignersService } from '../designers/designers.service';
import { UploadsService } from '../uploads/uploads.service';
import { Category } from '../categories/entities/category.entity';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductListCacheService } from './product-list-cache.service';
import { SellerProductsService } from './seller-products.service';
import { DataSource } from 'typeorm';

describe('SellerProductsService — ownership (Phase 2.2.8.6)', () => {
  let service: SellerProductsService;
  let products: jest.Mocked<Pick<Repository<Product>, 'findOne'>>;

  const ownerId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';
  const productId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    products = {
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SellerProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        {
          provide: getRepositoryToken(ProductImage),
          useValue: {},
        },
        { provide: getRepositoryToken(Category), useValue: {} },
        {
          provide: DesignersService,
          useValue: {},
        },
        {
          provide: UploadsService,
          useValue: {},
        },
        {
          provide: DataSource,
          useValue: { transaction: jest.fn() },
        },
        {
          provide: ProductListCacheService,
          useValue: {
            invalidate: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(SellerProductsService);
  });

  it('returns 403 when a user accesses another seller listing', async () => {
    products.findOne.mockResolvedValue({
      id: productId,
      sellerId: ownerId,
      status: ProductStatus.DRAFT,
    } as Product);

    await expect(
      service.findOwnedOrFail(otherUserId, productId),
    ).rejects.toThrow(
      new ForbiddenException('This listing belongs to another seller'),
    );
  });

  it('returns 404 when the listing does not exist', async () => {
    products.findOne.mockResolvedValue(null);

    await expect(service.findOwnedOrFail(ownerId, productId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns the listing when the caller owns it', async () => {
    const product = {
      id: productId,
      sellerId: ownerId,
      status: ProductStatus.DRAFT,
    } as Product;

    products.findOne.mockResolvedValue(product);

    await expect(service.findOwnedOrFail(ownerId, productId)).resolves.toBe(
      product,
    );
  });

  it('rejects deleteDraft for another seller', async () => {
    products.findOne.mockResolvedValue({
      id: productId,
      sellerId: ownerId,
      status: ProductStatus.DRAFT,
      images: [],
    } as unknown as Product);

    await expect(service.deleteDraft(otherUserId, productId)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
