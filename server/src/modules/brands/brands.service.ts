import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { paginate } from '../../common/utils/pagination.util';
import { BrandListQueryDto } from './dto/brand-list-query.dto';
import { Brand } from './entities/brand.entity';
import {
  BrandPublicDetail,
  BrandPublicSummary,
} from './types/brand-public.types';
import {
  toBrandPublicDetail,
  toBrandPublicSummary,
} from './utils/to-brand-public.util';

@Injectable()
export class BrandsService {
  constructor(
    @InjectRepository(Brand)
    private readonly brands: Repository<Brand>,
    private readonly redisService: RedisService,
  ) {}

  async list(
    query: BrandListQueryDto,
  ): Promise<PaginatedResult<BrandPublicSummary>> {
    const allActive = await this.getActiveBrandSummaries();
    let filtered = allActive;

    if (query.featured) {
      filtered = filtered.filter((brand) => brand.isFeatured);
    }

    if (query.search?.trim()) {
      const needle = query.search.trim().toLowerCase();
      filtered = filtered.filter((brand) =>
        brand.name.toLowerCase().includes(needle),
      );
    }

    filtered = this.sortBrands(filtered, query.sortBy, query.sortOrder);

    const start = query.skip;
    const items = filtered.slice(start, start + query.limit);

    return paginate(items, filtered.length, query.page, query.limit);
  }

  async findBySlug(slug: string): Promise<BrandPublicDetail> {
    const brand = await this.brands.findOne({
      where: { slug, isActive: true },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return toBrandPublicDetail(brand);
  }

  private async getActiveBrandSummaries(): Promise<BrandPublicSummary[]> {
    const cached = await this.readBrandCache();

    if (cached) {
      return cached;
    }

    const rows = await this.brands.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });

    const summaries = rows.map(toBrandPublicSummary);

    await this.writeBrandCache(summaries);

    return summaries;
  }

  private sortBrands(
    brands: BrandPublicSummary[],
    sortBy: string | undefined,
    sortOrder: 'ASC' | 'DESC',
  ): BrandPublicSummary[] {
    const field = sortBy === 'productCount' ? 'productCount' : 'name';
    const direction = sortOrder === 'ASC' ? 1 : -1;

    return [...brands].sort((left, right) => {
      const leftValue = left[field];
      const rightValue = right[field];

      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * direction;
      }

      return String(leftValue).localeCompare(String(rightValue)) * direction;
    });
  }

  private async readBrandCache(): Promise<BrandPublicSummary[] | null> {
    try {
      const raw = await this.redisService.getClient().get(CacheKeys.allBrands);

      return raw ? (JSON.parse(raw) as BrandPublicSummary[]) : null;
    } catch {
      return null;
    }
  }

  private async writeBrandCache(brands: BrandPublicSummary[]): Promise<void> {
    try {
      await this.redisService
        .getClient()
        .set(CacheKeys.allBrands, JSON.stringify(brands), {
          EX: CacheTtl.BRANDS,
        });
    } catch {
      // Cache misses must not break catalog reads.
    }
  }
}
