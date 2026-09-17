import {
  PaginatedResult,
  PaginationMeta,
} from '../interfaces/paginated-result.interface';

export const buildPaginationMeta = (
  totalItems: number,
  page: number,
  limit: number,
): PaginationMeta => {
  const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
};

export const paginate = <T>(
  items: T[],
  totalItems: number,
  page: number,
  limit: number,
): PaginatedResult<T> => ({
  items,
  meta: buildPaginationMeta(totalItems, page, limit),
});
