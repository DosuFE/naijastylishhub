import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RedisService } from '../../infrastructure/redis/redis.service';
import { BrandsService } from './brands.service';
import { BrandListQueryDto } from './dto/brand-list-query.dto';
import { Brand } from './entities/brand.entity';

describe('BrandsService', () => {
  let service: BrandsService;
  let brands: jest.Mocked<Pick<Repository<Brand>, 'find' | 'findOne'>>;

  beforeEach(async () => {
    brands = {
      find: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrandsService,
        { provide: getRepositoryToken(Brand), useValue: brands },
        {
          provide: RedisService,
          useValue: {
            getClient: () => ({
              get: jest.fn().mockResolvedValue(null),
              set: jest.fn().mockResolvedValue('OK'),
            }),
          },
        },
      ],
    }).compile();

    service = module.get(BrandsService);
  });

  it('paginates active brands from cache-backed source', async () => {
    brands.find.mockResolvedValue([
      {
        id: '1',
        name: 'Alpha',
        slug: 'alpha',
        description: null,
        logoUrl: null,
        bannerUrl: null,
        websiteUrl: null,
        countryOfOrigin: 'Nigeria',
        productCount: 0,
        isActive: true,
        isFeatured: false,
      } as Brand,
    ]);

    const query = Object.assign(new BrandListQueryDto(), {
      page: 1,
      limit: 20,
      sortOrder: 'ASC' as const,
    });

    const result = await service.list(query);

    expect(result.items).toHaveLength(1);
    expect(result.meta.totalItems).toBe(1);
  });

  it('throws 404 for unknown brand slug', async () => {
    brands.findOne.mockResolvedValue(null);

    await expect(service.findBySlug('missing')).rejects.toThrow(
      NotFoundException,
    );
  });
});
