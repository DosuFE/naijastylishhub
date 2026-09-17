import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '../../../common/constants/pagination.constant';
import { ProductGender } from '../../../common/enums/product.enum';
import { ProductQueryDto } from '../dto/product-query.dto';
import {
  buildProductListCacheKey,
  canonicalProductListQuery,
  isValidProductListCacheValue,
  productListFingerprint,
} from './product-list-cache.util';

function buildListQuery(
  input: Partial<ProductQueryDto> & Pick<ProductQueryDto, 'page' | 'limit'>,
): ProductQueryDto {
  return Object.assign(new ProductQueryDto(), input);
}

describe('product-list-cache.util', () => {
  it('uses the same fingerprint for equivalent queries regardless of property order', () => {
    const left = buildListQuery({
      page: 1,
      limit: 12,
      category: 'men',
      brand: 'swiss-voile',
      q: 'agbada',
    });
    const right = buildListQuery({
      q: 'agbada',
      brand: 'swiss-voile',
      category: 'men',
      limit: 12,
      page: 1,
    });

    expect(productListFingerprint(left)).toBe(productListFingerprint(right));
  });

  it('trims q the same way as ProductsService search handling', () => {
    const trimmed = buildListQuery({
      page: 1,
      limit: 20,
      q: 'agbada',
    });
    const padded = buildListQuery({
      page: 1,
      limit: 20,
      q: '  agbada  ',
    });

    expect(productListFingerprint(trimmed)).toBe(
      productListFingerprint(padded),
    );
    expect(canonicalProductListQuery(padded).q).toBe('agbada');
  });

  it('normalizes invalid sortBy to the validated default', () => {
    const invalid = buildListQuery({
      page: 1,
      limit: 20,
      sortBy: 'sellerId' as never,
    });
    const defaulted = buildListQuery({
      page: 1,
      limit: 20,
      sortBy: 'createdAt',
    });

    expect(productListFingerprint(invalid)).toBe(
      productListFingerprint(defaulted),
    );
  });

  it('treats omitted defaults the same as explicit defaults', () => {
    const omitted = buildListQuery({ page: 1, limit: 20 });
    const explicit = buildListQuery({
      page: DEFAULT_PAGE,
      limit: DEFAULT_PAGE_SIZE,
      sortBy: 'createdAt',
      sortOrder: 'DESC',
      inStockOnly: false,
    });

    expect(productListFingerprint(omitted)).toBe(
      productListFingerprint(explicit),
    );
  });

  it('changes the fingerprint for different pages, limits, filters, and sorts', () => {
    const base = buildListQuery({ page: 1, limit: 20 });
    const pageTwo = buildListQuery({ page: 2, limit: 20 });
    const smallerLimit = buildListQuery({ page: 1, limit: 12 });
    const filtered = buildListQuery({
      page: 1,
      limit: 20,
      gender: ProductGender.MEN,
    });
    const sorted = buildListQuery({
      page: 1,
      limit: 20,
      sortBy: 'soldCount',
      sortOrder: 'ASC',
    });

    const baseFingerprint = productListFingerprint(base);

    expect(productListFingerprint(pageTwo)).not.toBe(baseFingerprint);
    expect(productListFingerprint(smallerLimit)).not.toBe(baseFingerprint);
    expect(productListFingerprint(filtered)).not.toBe(baseFingerprint);
    expect(productListFingerprint(sorted)).not.toBe(baseFingerprint);
  });

  it('builds versioned cache keys without delimiter collisions', () => {
    const query = buildListQuery({ page: 1, limit: 20, category: 'men' });
    const fingerprint = productListFingerprint(query);

    expect(buildProductListCacheKey(3, query)).toBe(
      `catalog:products:list:v3:${fingerprint}`,
    );
    expect(buildProductListCacheKey(3, query)).not.toBe(
      buildProductListCacheKey(31, query),
    );
  });

  it('accepts valid paginated ProductCard cache values', () => {
    expect(
      isValidProductListCacheValue({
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
    ).toBe(true);
  });

  it('rejects malformed cache values', () => {
    expect(isValidProductListCacheValue(null)).toBe(false);
    expect(isValidProductListCacheValue({ items: [] })).toBe(false);
    expect(
      isValidProductListCacheValue({
        items: [],
        meta: { page: '1' },
      }),
    ).toBe(false);
  });
});
