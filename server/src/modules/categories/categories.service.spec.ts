import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ProductGender } from '../../common/enums/product.enum';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let categories: jest.Mocked<
    Pick<Repository<Category>, 'find' | 'findOne' | 'createQueryBuilder'>
  >;
  let redisGet: jest.Mock;
  let redisSet: jest.Mock;

  beforeEach(async () => {
    categories = {
      find: jest.fn(),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    redisGet = jest.fn().mockResolvedValue(null);
    redisSet = jest.fn().mockResolvedValue('OK');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: getRepositoryToken(Category), useValue: categories },
        {
          provide: RedisService,
          useValue: {
            getClient: () => ({ get: redisGet, set: redisSet }),
          },
        },
      ],
    }).compile();

    service = module.get(CategoriesService);
  });

  it('lists only active categories in deterministic order', async () => {
    categories.find.mockResolvedValue([
      { id: '1', slug: 'men', isActive: true } as Category,
    ]);

    await service.listActive();

    expect(categories.find).toHaveBeenCalledWith({
      where: { isActive: true },
      order: { depth: 'ASC', position: 'ASC', name: 'ASC' },
    });
  });

  it('returns cached category tree when present', async () => {
    redisGet.mockResolvedValue(
      JSON.stringify([{ id: '1', slug: 'men', children: [] }]),
    );

    const tree = await service.getTree();

    expect(tree).toEqual([{ id: '1', slug: 'men', children: [] }]);
    expect(categories.find).not.toHaveBeenCalled();
  });

  it('throws 404 for unknown slug', async () => {
    categories.findOne.mockResolvedValue(null);

    await expect(service.findBySlug('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('resolves descendant ids using materialized paths', async () => {
    categories.findOne.mockResolvedValue({
      id: 'dept',
      path: 'men',
    } as Category);

    const queryBuilder = {
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([{ id: 'dept' }, { id: 'leaf' }]),
    };

    categories.createQueryBuilder = jest
      .fn()
      .mockReturnValue(queryBuilder) as never;

    const ids = await service.resolveDescendantCategoryIds('men');

    expect(ids).toEqual(['dept', 'leaf']);
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      '(category.id = :categoryId OR category.path LIKE :pathPrefix)',
      { categoryId: 'dept', pathPrefix: 'men/%' },
    );
  });
});
