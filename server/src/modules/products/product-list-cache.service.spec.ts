import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import { ProductQueryDto } from './dto/product-query.dto';
import { ProductListCacheService } from './product-list-cache.service';
import { buildProductListCacheKey } from './utils/product-list-cache.util';

function buildListQuery(
  input: Partial<ProductQueryDto> & Pick<ProductQueryDto, 'page' | 'limit'>,
): ProductQueryDto {
  return Object.assign(new ProductQueryDto(), input);
}

describe('ProductListCacheService', () => {
  const cachedValue = {
    items: [],
    meta: {
      page: 1,
      limit: 20,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },
  };

  function createService(redis: {
    get: jest.Mock;
    getJson: jest.Mock;
    setJson: jest.Mock;
    getClient: jest.Mock;
  }) {
    return new ProductListCacheService(redis as never);
  }

  it('returns cached values for the current version', async () => {
    const redis = {
      get: jest.fn().mockResolvedValue('2'),
      getJson: jest.fn().mockResolvedValue(cachedValue),
      setJson: jest.fn(),
      getClient: jest.fn(),
    };
    const service = createService(redis);
    const query = buildListQuery({ page: 1, limit: 20 });

    await expect(service.tryGet(query, 2)).resolves.toEqual(cachedValue);
    expect(redis.getJson).toHaveBeenCalledWith(
      buildProductListCacheKey(2, query),
    );
  });

  it('treats malformed cache values as a miss', async () => {
    const redis = {
      get: jest.fn(),
      getJson: jest.fn().mockResolvedValue({ items: 'bad' }),
      setJson: jest.fn(),
      getClient: jest.fn(),
    };
    const service = createService(redis);

    await expect(
      service.tryGet(buildListQuery({ page: 1, limit: 20 }), 1),
    ).resolves.toBeNull();
  });

  it('writes cache entries with the configured TTL', async () => {
    const redis = {
      get: jest.fn(),
      getJson: jest.fn(),
      setJson: jest.fn().mockResolvedValue(undefined),
      getClient: jest.fn(),
    };
    const service = createService(redis);
    const query = buildListQuery({ page: 1, limit: 20 });

    await service.trySet(query, 4, cachedValue);

    expect(redis.setJson).toHaveBeenCalledWith(
      buildProductListCacheKey(4, query),
      cachedValue,
      CacheTtl.PRODUCT_LIST,
    );
    expect(CacheTtl.PRODUCT_LIST).toBe(300);
  });

  it('increments the list namespace version on invalidation', async () => {
    const incr = jest.fn().mockResolvedValue(5);
    const redis = {
      get: jest.fn(),
      getJson: jest.fn(),
      setJson: jest.fn(),
      getClient: jest.fn().mockReturnValue({ incr }),
    };
    const service = createService(redis);

    await service.invalidate();

    expect(incr).toHaveBeenCalledWith(CacheKeys.productListVersion);
  });

  it('serves only entries written under the current version', async () => {
    const query = buildListQuery({ page: 1, limit: 20 });
    const versionOneKey = buildProductListCacheKey(1, query);
    const versionTwoKey = buildProductListCacheKey(2, query);
    const staleValue = {
      items: [{ id: 'stale' }],
      meta: cachedValue.meta,
    };

    const redis = {
      get: jest.fn(),
      getJson: jest
        .fn()
        .mockImplementation(async (key: string) =>
          key === versionOneKey ? staleValue : null,
        ),
      setJson: jest.fn(),
      getClient: jest.fn(),
    };
    const service = createService(redis);

    await expect(service.tryGet(query, 1)).resolves.toEqual(staleValue);
    await expect(service.tryGet(query, 2)).resolves.toBeNull();
    expect(versionOneKey).not.toBe(versionTwoKey);
  });

  it('returns version 0 when Redis read fails', async () => {
    const redis = {
      get: jest.fn().mockRejectedValue(new Error('down')),
      getJson: jest.fn(),
      setJson: jest.fn(),
      getClient: jest.fn(),
    };
    const service = createService(redis);

    await expect(service.readVersion()).resolves.toBe(0);
  });

  it('does not throw when Redis write or invalidation fails', async () => {
    const redis = {
      get: jest.fn(),
      getJson: jest.fn(),
      setJson: jest.fn().mockRejectedValue(new Error('down')),
      getClient: jest.fn().mockReturnValue({
        incr: jest.fn().mockRejectedValue(new Error('down')),
      }),
    };
    const service = createService(redis);
    const query = buildListQuery({ page: 1, limit: 20 });

    await expect(
      service.trySet(query, 1, cachedValue),
    ).resolves.toBeUndefined();
    await expect(service.invalidate()).resolves.toBeUndefined();
  });
});
