import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DesignerStatus } from '../../common/enums/designer.enum';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { toIlikeContains } from '../../common/utils/ilike.util';
import { paginate } from '../../common/utils/pagination.util';
import { ProductQueryDto } from '../products/dto/product-query.dto';
import { ProductsService } from '../products/products.service';
import type { ProductCard } from '../products/types/product-public.types';
import {
  DESIGNER_SORT_COLUMNS,
  DesignerListQueryDto,
  DesignerProductsQueryDto,
} from './dto/designer-list-query.dto';
import { Designer } from './entities/designer.entity';
import {
  DesignerPublicDetail,
  DesignerPublicDetailResponse,
  DesignerPublicSummary,
} from './types/designer-public.types';
import {
  toDesignerPublicDetail,
  toDesignerPublicSummary,
} from './utils/to-designer-public.util';

@Injectable()
export class DesignersPublicService {
  constructor(
    @InjectRepository(Designer)
    private readonly designers: Repository<Designer>,
    private readonly productsService: ProductsService,
  ) {}

  async list(
    query: DesignerListQueryDto,
  ): Promise<PaginatedResult<DesignerPublicSummary>> {
    const qb = this.designers
      .createQueryBuilder('designer')
      .where('designer.status = :status', { status: DesignerStatus.APPROVED });

    if (query.search?.trim()) {
      const pattern = toIlikeContains(query.search);
      qb.andWhere(
        '(designer.storeName ILIKE :pattern OR designer.city ILIKE :pattern OR designer.state ILIKE :pattern OR designer.bio ILIKE :pattern)',
        { pattern },
      );
    }

    if (query.acceptingOrders) {
      qb.andWhere('designer.isAcceptingOrders = :acceptingOrders', {
        acceptingOrders: true,
      });
    }

    if (query.verificationLevel) {
      qb.andWhere('designer.verificationLevel = :verificationLevel', {
        verificationLevel: query.verificationLevel,
      });
    }

    const [rows, total] = await qb
      .orderBy(DESIGNER_SORT_COLUMNS[query.validatedSortBy], query.sortOrder)
      .skip(query.skip)
      .take(query.limit)
      .getManyAndCount();

    return paginate(
      rows.map(toDesignerPublicSummary),
      total,
      query.page,
      query.limit,
    );
  }

  async findBySlug(
    slug: string,
    productsQuery: DesignerProductsQueryDto,
  ): Promise<DesignerPublicDetailResponse> {
    const designer = await this.findApprovedBySlugOrFail(slug);

    const productListQuery = Object.assign(new ProductQueryDto(), {
      page: productsQuery.page,
      limit: productsQuery.limit,
      sortBy: 'createdAt' as const,
      sortOrder: productsQuery.sortOrder,
      designer: slug,
    });

    const products = await this.productsService.list(productListQuery);

    return {
      designer: toDesignerPublicDetail(designer),
      products,
    };
  }

  private async findApprovedBySlugOrFail(slug: string): Promise<Designer> {
    const designer = await this.designers.findOne({
      where: { slug, status: DesignerStatus.APPROVED },
    });

    if (!designer) {
      throw new NotFoundException('Designer storefront not found');
    }

    return designer;
  }
}
