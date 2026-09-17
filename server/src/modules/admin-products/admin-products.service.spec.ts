import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { ProductStatus } from '../../common/enums/product.enum';
import { DesignersService } from '../designers/designers.service';
import { Product } from '../products/entities/product.entity';
import { SellerProductsService } from '../products/seller-products.service';
import { UsersService } from '../users/users.service';
import { AdminProductsService } from './admin-products.service';

describe('AdminProductsService', () => {
  let service: AdminProductsService;
  let products: jest.Mocked<
    Pick<Repository<Product>, 'findOne' | 'createQueryBuilder'>
  >;
  let sellerProducts: jest.Mocked<
    Pick<
      SellerProductsService,
      | 'createDraft'
      | 'updateDraft'
      | 'deleteDraft'
      | 'publish'
      | 'unpublish'
      | 'addImages'
      | 'removeImage'
      | 'setPrimaryImage'
    >
  >;

  const sellerUserId = '11111111-1111-1111-1111-111111111111';
  const otherSellerId = '22222222-2222-2222-2222-222222222222';
  const productId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    products = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    sellerProducts = {
      createDraft: jest.fn(),
      updateDraft: jest.fn(),
      deleteDraft: jest.fn(),
      publish: jest.fn(),
      unpublish: jest.fn(),
      addImages: jest.fn(),
      removeImage: jest.fn(),
      setPrimaryImage: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: SellerProductsService, useValue: sellerProducts },
        {
          provide: UsersService,
          useValue: {
            findByIdOrFail: jest.fn().mockResolvedValue({ id: sellerUserId }),
          },
        },
        {
          provide: DesignersService,
          useValue: {
            requireStorefront: jest
              .fn()
              .mockResolvedValue({ id: 'designer-1' }),
          },
        },
      ],
    }).compile();

    service = module.get(AdminProductsService);
  });

  it('delegates create to seller service with explicit sellerUserId', async () => {
    sellerProducts.createDraft.mockResolvedValue({
      id: productId,
      sellerId: sellerUserId,
    } as Product);

    products.findOne.mockResolvedValue({
      id: productId,
      sellerId: sellerUserId,
      name: 'Test',
      slug: 'test',
      basePrice: 1000,
      currency: 'NGN',
      status: ProductStatus.DRAFT,
      totalStock: 0,
      reservedStock: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      images: [],
      variants: [],
    } as Product);

    await service.create(
      {
        sellerUserId,
        name: 'Royal Agbada',
        basePrice: 78000,
        categoryId: '44444444-4444-4444-4444-444444444444',
      },
      [],
    );

    expect(sellerProducts.createDraft).toHaveBeenCalledWith(
      sellerUserId,
      expect.objectContaining({ name: 'Royal Agbada' }),
      [],
    );
    const createCallUserId = sellerProducts.createDraft.mock.calls[0]?.[0];
    expect(createCallUserId).toBe(sellerUserId);
  });

  it('updates using the product owner sellerId, not the admin caller', async () => {
    products.findOne.mockResolvedValue({
      id: productId,
      sellerId: otherSellerId,
    } as Product);

    sellerProducts.updateDraft.mockResolvedValue({} as Product);
    products.findOne
      .mockResolvedValueOnce({
        id: productId,
        sellerId: otherSellerId,
      } as Product)
      .mockResolvedValueOnce({
        id: productId,
        sellerId: otherSellerId,
        name: 'Updated',
        slug: 'updated',
        basePrice: 1000,
        currency: 'NGN',
        status: ProductStatus.DRAFT,
        totalStock: 0,
        reservedStock: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        images: [],
        variants: [],
      } as Product);

    await service.update(productId, { name: 'Updated' });

    expect(sellerProducts.updateDraft).toHaveBeenCalledWith(
      otherSellerId,
      productId,
      { name: 'Updated' },
    );
  });

  it('throws when product has no seller assignment', async () => {
    products.findOne.mockResolvedValue({
      id: productId,
      sellerId: null,
    } as Product);

    await expect(service.publish(productId)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws 404 when product is missing', async () => {
    products.findOne.mockResolvedValue(null);

    await expect(service.findById(productId)).rejects.toThrow(
      NotFoundException,
    );
  });
});
