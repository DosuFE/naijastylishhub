import { createHash } from 'crypto';

import { CacheKeys } from '../../../common/constants/cache-keys.constant';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '../../../common/constants/pagination.constant';
import type { PaginatedResult } from '../../../common/interfaces/paginated-result.interface';
import {
  ProductQueryDto,
  type ProductSortField,
} from '../dto/product-query.dto';
import type { ProductCard } from '../types/product-public.types';

export interface CanonicalProductListQuery {
  brand: string | null;
  category: string | null;
  color: string | null;
  designer: string | null;
  gender: ProductQueryDto['gender'] | null;
  inStockOnly: boolean;
  limit: number;
  maxPrice: number | null;
  minPrice: number | null;
  minRating: number | null;
  page: number;
  q: string | null;
  size: string | null;
  sortBy: ProductSortField;
  sortOrder: 'ASC' | 'DESC';
  style: ProductQueryDto['style'] | null;
}

/** Normalizes the public list query the same way {@link ProductsService.list} uses it. */
export function canonicalProductListQuery(
  query: ProductQueryDto,
): CanonicalProductListQuery {
  const trimmedQ = query.q?.trim();

  return {
    q: trimmedQ ? trimmedQ : null,
    category: query.category ?? null,
    brand: query.brand ?? null,
    designer: query.designer ?? null,
    gender: query.gender ?? null,
    style: query.style ?? null,
    size: query.size ?? null,
    color: query.color ?? null,
    minPrice: query.minPrice ?? null,
    maxPrice: query.maxPrice ?? null,
    minRating: query.minRating ?? null,
    inStockOnly: query.inStockOnly ?? false,
    sortBy: query.validatedSortBy,
    sortOrder: query.sortOrder ?? 'DESC',
    page: query.page ?? DEFAULT_PAGE,
    limit: query.limit ?? DEFAULT_PAGE_SIZE,
  };
}

function stableStringify(value: CanonicalProductListQuery): string {
  const keys = Object.keys(value).sort() as (keyof CanonicalProductListQuery)[];

  const sorted = Object.fromEntries(
    keys.map((key) => [key, value[key]]),
  ) as unknown as CanonicalProductListQuery;

  return JSON.stringify(sorted);
}

export function productListFingerprint(query: ProductQueryDto): string {
  return createHash('sha256')
    .update(stableStringify(canonicalProductListQuery(query)))
    .digest('hex');
}

export function buildProductListCacheKey(
  version: number,
  query: ProductQueryDto,
): string {
  return CacheKeys.productListAtVersion(version, productListFingerprint(query));
}

export function isValidProductListCacheValue(
  value: unknown,
): value is PaginatedResult<ProductCard> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;

  if (!Array.isArray(record.items)) {
    return false;
  }

  if (!record.meta || typeof record.meta !== 'object') {
    return false;
  }

  const meta = record.meta as Record<string, unknown>;

  return (
    typeof meta.page === 'number' &&
    typeof meta.limit === 'number' &&
    typeof meta.totalItems === 'number' &&
    typeof meta.totalPages === 'number' &&
    typeof meta.hasNextPage === 'boolean' &&
    typeof meta.hasPreviousPage === 'boolean'
  );
}
