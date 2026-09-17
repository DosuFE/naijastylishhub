import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Brand } from '../brands/entities/brand.entity';
import { CategoriesService } from '../categories/categories.service';
import { Designer } from '../designers/entities/designer.entity';
import { ProductQueryDto } from './dto/product-query.dto';
import { Product } from './entities/product.entity';
import { ProductListCacheService } from './product-list-cache.service';
import { ProductsService } from './products.service';

function buildListQuery(
  input: Partial<ProductQueryDto> & Pick<ProductQueryDto, 'page' | 'limit'>,
): ProductQueryDto {
  return Object.assign(new ProductQueryDto(), input);
}

describe('ProductsService product list cache (HP-8.3)', () => {
  let service: ProductsService;
  let productListCache: jest.Mocked<
    Pick<
      ProductListCacheService,
      'readVersion' | 'tryGet' | 'trySet' | 'invalidate'
    >
  >;

  const cachedResult = {
    items: [],
    meta: {
      page: 1,
      limit: 20,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  beforeEach(async () => {
    const idQueryBuilder = {
      clone: jest.fn(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      distinct: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(0),
      getRawMany: jest.fn().mockResolvedValue([]),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
    };

    idQueryBuilder.clone.mockReturnValue(idQueryBuilder);

    productListCache = {
      readVersion: jest.fn().mockResolvedValue(1),
      tryGet: jest.fn().mockResolvedValue(null),
      trySet: jest.fn().mockResolvedValue(undefined),
      invalidate: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: {
            createQueryBuilder: jest.fn().mockReturnValue(idQueryBuilder),
          },
        },
        {
          provide: getRepositoryToken(Brand),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: getRepositoryToken(Designer),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: CategoriesService,
          useValue: {
            resolveDescendantCategoryIds: jest.fn().mockResolvedValue(null),
          },
        },
        { provide: ProductListCacheService, useValue: productListCache },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('returns cached list responses without querying the database', async () => {
    productListCache.tryGet.mockResolvedValue(cachedResult);

    const result = await service.list(buildListQuery({ page: 1, limit: 20 }));

    expect(result).toEqual(cachedResult);
    expect(productListCache.trySet).not.toHaveBeenCalled();
  });

  it('writes to Redis after a cache miss when the version is stable', async () => {
    productListCache.readVersion.mockResolvedValue(2);

    const result = await service.list(buildListQuery({ page: 1, limit: 20 }));

    expect(result.meta.totalItems).toBe(0);
    expect(productListCache.trySet).toHaveBeenCalledWith(
      expect.any(ProductQueryDto),
      2,
      result,
    );
  });

  it('skips cache writes when the namespace version changes during the DB query', async () => {
    productListCache.readVersion
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(4);

    await service.list(buildListQuery({ page: 1, limit: 20 }));

    expect(productListCache.trySet).not.toHaveBeenCalled();
  });

  it('still returns database results when Redis reports a cache miss', async () => {
    productListCache.tryGet.mockResolvedValue(null);

    await expect(
      service.list(buildListQuery({ page: 1, limit: 20 })),
    ).resolves.toEqual(
      expect.objectContaining({
        meta: expect.objectContaining({ totalItems: 0 }),
      }),
    );
  });

  it('reads with the bumped version after invalidation so stale entries are unreachable', async () => {
    const staleResult = {
      items: [{ id: 'stale-product' }],
      meta: cachedResult.meta,
    };

    productListCache.readVersion.mockResolvedValue(2);
    productListCache.tryGet.mockImplementation(async (_query, version) =>
      version === 1 ? staleResult : null,
    );

    const result = await service.list(buildListQuery({ page: 1, limit: 20 }));

    expect(productListCache.tryGet).toHaveBeenCalledWith(
      expect.any(ProductQueryDto),
      2,
    );
    expect(result).not.toEqual(staleResult);
    expect(result.meta.totalItems).toBe(0);
  });
});
