import { Injectable, Logger } from '@nestjs/common';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { ProductQueryDto } from './dto/product-query.dto';
import type { ProductCard } from './types/product-public.types';
import {
  buildProductListCacheKey,
  isValidProductListCacheValue,
} from './utils/product-list-cache.util';

@Injectable()
export class ProductListCacheService {
  private readonly logger = new Logger(ProductListCacheService.name);

  constructor(private readonly redis: RedisService) {}

  async readVersion(): Promise<number> {
    try {
      const raw = await this.redis.get(CacheKeys.productListVersion);

      if (raw === null) {
        return 0;
      }

      const parsed = Number(raw);

      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch (error) {
      this.logger.warn(
        `Product list cache version read failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return 0;
    }
  }

  async tryGet(
    query: ProductQueryDto,
    version: number,
  ): Promise<PaginatedResult<ProductCard> | null> {
    try {
      const key = buildProductListCacheKey(version, query);
      const cached = await this.redis.getJson<unknown>(key);

      if (!isValidProductListCacheValue(cached)) {
        if (cached !== null) {
          this.logger.warn(
            `Discarding malformed product list cache entry at "${key}"`,
          );
        }

        return null;
      }

      return cached;
    } catch (error) {
      this.logger.warn(
        `Product list cache read failed: ${error instanceof Error ? error.message : String(error)}`,
      );

      return null;
    }
  }

  async trySet(
    query: ProductQueryDto,
    version: number,
    value: PaginatedResult<ProductCard>,
  ): Promise<void> {
    try {
      const key = buildProductListCacheKey(version, query);
      await this.redis.setJson(key, value, CacheTtl.PRODUCT_LIST);
    } catch (error) {
      this.logger.warn(
        `Product list cache write failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /** Bumps the list namespace version so new reads skip stale entries. */
  async invalidate(): Promise<void> {
    try {
      await this.redis.getClient().incr(CacheKeys.productListVersion);
    } catch (error) {
      this.logger.warn(
        `Product list cache invalidation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
