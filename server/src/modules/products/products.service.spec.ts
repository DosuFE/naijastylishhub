import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DesignerStatus } from '../../common/enums/designer.enum';
import { ProductStatus } from '../../common/enums/product.enum';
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

describe('ProductsService', () => {
  let service: ProductsService;
  let products: jest.Mocked<
    Pick<Repository<Product>, 'find' | 'createQueryBuilder'>
  >;
  let brands: jest.Mocked<Pick<Repository<Brand>, 'findOne'>>;
  let designers: jest.Mocked<Pick<Repository<Designer>, 'findOne'>>;
  let categoriesService: jest.Mocked<
    Pick<CategoriesService, 'resolveDescendantCategoryIds'>
  >;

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

    products = {
      find: jest.fn().mockResolvedValue([]),
      createQueryBuilder: jest.fn().mockReturnValue(idQueryBuilder),
    };

    brands = {
      findOne: jest.fn().mockResolvedValue(null),
    };

    designers = {
      findOne: jest.fn().mockResolvedValue(null),
    };

    categoriesService = {
      resolveDescendantCategoryIds: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        {
          provide: getRepositoryToken(Brand),
          useValue: brands,
        },
        {
          provide: getRepositoryToken(Designer),
          useValue: designers,
        },
        { provide: CategoriesService, useValue: categoriesService },
        {
          provide: ProductListCacheService,
          useValue: {
            readVersion: jest.fn().mockResolvedValue(0),
            tryGet: jest.fn().mockResolvedValue(null),
            trySet: jest.fn().mockResolvedValue(undefined),
            invalidate: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('returns empty pagination when category filter resolves no ids', async () => {
    const result = await service.list({
      page: 1,
      limit: 20,
      sortOrder: 'DESC',
      category: 'missing',
    } as never);

    expect(result.items).toEqual([]);
    expect(result.meta.totalItems).toBe(0);
  });

  it('returns empty pagination when brand slug does not resolve', async () => {
    categoriesService.resolveDescendantCategoryIds.mockResolvedValue([
      'category-1',
    ]);
    brands.findOne.mockResolvedValue(null);

    const result = await service.list(
      buildListQuery({
        page: 1,
        limit: 20,
        category: 'men',
        brand: 'missing-brand',
      }),
    );

    expect(result.items).toEqual([]);
    expect(result.meta.totalItems).toBe(0);
  });

  it('returns empty pagination when designer slug does not resolve', async () => {
    categoriesService.resolveDescendantCategoryIds.mockResolvedValue([
      'category-1',
    ]);
    designers.findOne.mockResolvedValue(null);

    const result = await service.list(
      buildListQuery({
        page: 1,
        limit: 20,
        category: 'men',
        designer: 'missing-designer',
      }),
    );

    expect(result.items).toEqual([]);
    expect(result.meta.totalItems).toBe(0);
  });

  it('resolves category, brand, and designer filters before listing', async () => {
    categoriesService.resolveDescendantCategoryIds.mockResolvedValue([
      'category-1',
    ]);
    brands.findOne.mockResolvedValue({ id: 'brand-1' } as Brand);
    designers.findOne.mockResolvedValue({ id: 'designer-1' } as Designer);

    await service.list(
      buildListQuery({
        page: 1,
        limit: 20,
        category: 'men',
        brand: 'swiss-voile',
        designer: 'adaora',
      }),
    );

    expect(categoriesService.resolveDescendantCategoryIds).toHaveBeenCalledWith(
      'men',
    );
    expect(brands.findOne).toHaveBeenCalledWith({
      where: { slug: 'swiss-voile', isActive: true },
      select: { id: true },
    });
    expect(designers.findOne).toHaveBeenCalledWith({
      where: { slug: 'adaora', status: DesignerStatus.APPROVED },
      select: { id: true },
    });
  });

  it('starts category, brand, and designer resolution concurrently', async () => {
    const started = {
      category: false,
      brand: false,
      designer: false,
    };
    let releaseCategory!: () => void;
    let releaseBrand!: () => void;
    let releaseDesigner!: () => void;

    categoriesService.resolveDescendantCategoryIds.mockImplementation(
      () =>
        new Promise<string[]>((resolve) => {
          started.category = true;
          releaseCategory = () => resolve(['category-1']);
        }),
    );
    brands.findOne.mockImplementation(
      () =>
        new Promise<Brand | null>((resolve) => {
          started.brand = true;
          releaseBrand = () => resolve({ id: 'brand-1' } as Brand);
        }),
    );
    designers.findOne.mockImplementation(
      () =>
        new Promise<Designer | null>((resolve) => {
          started.designer = true;
          releaseDesigner = () => resolve({ id: 'designer-1' } as Designer);
        }),
    );

    const listPromise = service.list(
      buildListQuery({
        page: 1,
        limit: 20,
        category: 'men',
        brand: 'swiss-voile',
        designer: 'adaora',
      }),
    );

    await Promise.resolve();
    await Promise.resolve();

    expect(started).toEqual({
      category: true,
      brand: true,
      designer: true,
    });

    releaseCategory();
    releaseBrand();
    releaseDesigner();
    await listPromise;
  });

  it('throws 404 when active product slug is missing', async () => {
    const detailQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };

    products.createQueryBuilder.mockReturnValueOnce(
      detailQueryBuilder as never,
    );

    await expect(service.findBySlug('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('applies public catalog visibility clauses in list queries', async () => {
    await service.list({
      page: 1,
      limit: 20,
      sortOrder: 'DESC',
    } as never);

    const qb = products.createQueryBuilder.mock.results[0]?.value as {
      where: jest.Mock;
      andWhere: jest.Mock;
    };

    expect(qb.where).toHaveBeenCalledWith(
      'product.status = :status',
      expect.objectContaining({ status: ProductStatus.ACTIVE }),
    );
    expect(qb.andWhere).toHaveBeenCalledWith(
      '(product.designerId IS NULL OR designer.status = :designerStatus)',
      expect.objectContaining({ designerStatus: DesignerStatus.APPROVED }),
    );
  });

  it.each([
    ['createdAt', 'DESC'],
    ['createdAt', 'ASC'],
    ['soldCount', 'DESC'],
    ['soldCount', 'ASC'],
  ] as const)(
    'includes the sort column in DISTINCT id queries for %s %s',
    async (sortBy, sortOrder) => {
      await service.list(
        buildListQuery({
          page: 1,
          limit: 6,
          sortBy,
          sortOrder,
        }),
      );

      const qb = products.createQueryBuilder.mock.results[0]?.value as {
        addSelect: jest.Mock;
        orderBy: jest.Mock;
        addOrderBy: jest.Mock;
      };

      expect(qb.addSelect).toHaveBeenCalledWith(
        expect.stringMatching(/^product\.(createdAt|soldCount)$/),
        'sortValue',
      );
      expect(qb.orderBy).toHaveBeenCalledWith(
        expect.stringMatching(/^product\.(createdAt|soldCount)$/),
        sortOrder,
      );
      expect(qb.addOrderBy).toHaveBeenCalledWith('product.id', sortOrder);
    },
  );

  it('includes createdAt in DISTINCT id queries for listFeatured', async () => {
    await service.listFeatured({ limit: 6 });

    const qb = products.createQueryBuilder.mock.results[0]?.value as {
      addSelect: jest.Mock;
      orderBy: jest.Mock;
    };

    expect(qb.addSelect).toHaveBeenCalledWith('product.createdAt', 'sortValue');
    expect(qb.orderBy).toHaveBeenCalledWith('product.createdAt', 'DESC');
  });
});

describe('ProductsService HP-8.2 list card reload', () => {
  let service: ProductsService;
  let products: jest.Mocked<Pick<Repository<Product>, 'createQueryBuilder'>>;

  beforeEach(async () => {
    const filterQueryBuilder = {
      clone: jest.fn(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      distinct: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      offset: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(1),
      getRawMany: jest.fn().mockResolvedValue([{ id: 'product-1' }]),
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
    };

    filterQueryBuilder.clone.mockReturnValue(filterQueryBuilder);

    const reloadQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    products = {
      createQueryBuilder: jest
        .fn()
        .mockReturnValueOnce(filterQueryBuilder)
        .mockReturnValueOnce(reloadQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        {
          provide: getRepositoryToken(Brand),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(Designer),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: CategoriesService,
          useValue: { resolveDescendantCategoryIds: jest.fn() },
        },
        {
          provide: ProductListCacheService,
          useValue: {
            readVersion: jest.fn().mockResolvedValue(0),
            tryGet: jest.fn().mockResolvedValue(null),
            trySet: jest.fn().mockResolvedValue(undefined),
            invalidate: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('loads only the primary listing image for card reload queries', async () => {
    await service.list({
      page: 1,
      limit: 20,
      sortOrder: 'DESC',
    } as never);

    const reloadQueryBuilder = products.createQueryBuilder.mock.results[1]
      ?.value as {
      leftJoinAndSelect: jest.Mock;
      select: jest.Mock;
    };

    expect(reloadQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
      'product.images',
      'images',
      expect.stringContaining('ORDER BY pi."isPrimary" DESC'),
    );

    const selectedColumns = reloadQueryBuilder.select.mock.calls[0]?.[0] as
      string[] | undefined;

    expect(selectedColumns).toEqual(
      expect.arrayContaining([
        'product.id',
        'product.name',
        'product.shortDescription',
        'images.url',
        'images.blurDataUrl',
      ]),
    );
    expect(selectedColumns).not.toContain('product.description');
    expect(selectedColumns).not.toContain('product.metaTitle');
  });
});
