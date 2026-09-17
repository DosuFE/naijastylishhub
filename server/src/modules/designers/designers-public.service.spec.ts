import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DesignerStatus } from '../../common/enums/designer.enum';
import { ProductsService } from '../products/products.service';
import {
  DesignerListQueryDto,
  DesignerProductsQueryDto,
} from './dto/designer-list-query.dto';
import { DesignersPublicService } from './designers-public.service';
import { Designer } from './entities/designer.entity';

describe('DesignersPublicService', () => {
  let service: DesignersPublicService;
  let designers: jest.Mocked<
    Pick<Repository<Designer>, 'findOne' | 'createQueryBuilder'>
  >;
  let productsService: jest.Mocked<Pick<ProductsService, 'list'>>;
  let queryBuilder: {
    where: jest.Mock;
    andWhere: jest.Mock;
    orderBy: jest.Mock;
    skip: jest.Mock;
    take: jest.Mock;
    getManyAndCount: jest.Mock;
  };

  beforeEach(async () => {
    queryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };

    designers = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };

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
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DesignersPublicService,
        { provide: getRepositoryToken(Designer), useValue: designers },
        { provide: ProductsService, useValue: productsService },
      ],
    }).compile();

    service = module.get(DesignersPublicService);
  });

  it('lists only approved designers', async () => {
    const query = Object.assign(new DesignerListQueryDto(), {
      page: 1,
      limit: 20,
      sortOrder: 'ASC' as const,
    });

    await service.list(query);

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'designer.status = :status',
      { status: DesignerStatus.APPROVED },
    );
  });

  it('returns 404 for unknown slug', async () => {
    designers.findOne.mockResolvedValue(null);

    const query = Object.assign(new DesignerProductsQueryDto(), {
      page: 1,
      limit: 20,
      sortOrder: 'DESC' as const,
    });

    await expect(service.findBySlug('missing', query)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('reuses ProductsService visibility rules for storefront products', async () => {
    designers.findOne.mockResolvedValue({
      id: '11111111-1111-1111-1111-111111111111',
      slug: 'adeyemi-couture',
      status: DesignerStatus.APPROVED,
    } as Designer);

    const query = Object.assign(new DesignerProductsQueryDto(), {
      page: 1,
      limit: 20,
      sortOrder: 'DESC' as const,
    });

    await service.findBySlug('adeyemi-couture', query);

    expect(productsService.list).toHaveBeenCalledWith(
      expect.objectContaining({ designer: 'adeyemi-couture' }),
    );
  });
});
