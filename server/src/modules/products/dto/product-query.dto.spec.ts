import { validate } from 'class-validator';

import { ProductGender } from '../../../common/enums/product.enum';
import { ProductQueryDto } from './product-query.dto';

describe('ProductQueryDto (Phase 2.2.12.4.4)', () => {
  it('rejects page sizes above the catalog maximum', async () => {
    const dto = Object.assign(new ProductQueryDto(), {
      page: 1,
      limit: 101,
      sortOrder: 'DESC',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'limit')).toBe(true);
  });

  it('rejects invalid gender enums', async () => {
    const dto = Object.assign(new ProductQueryDto(), {
      gender: 'invalid' as ProductGender,
      sortOrder: 'DESC',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'gender')).toBe(true);
  });

  it('rejects invalid sort fields', async () => {
    const dto = Object.assign(new ProductQueryDto(), {
      sortBy: 'sellerId',
      sortOrder: 'DESC',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'sortBy')).toBe(true);
  });

  it('accepts valid catalog filters', async () => {
    const dto = Object.assign(new ProductQueryDto(), {
      q: 'kaftan',
      category: 'men',
      brand: 'swiss-voile',
      designer: 'adeyemi-couture',
      gender: ProductGender.MEN,
      style: 'kaftan',
      size: 'L',
      color: 'Gold',
      minPrice: 10000,
      maxPrice: 50000,
      minRating: 4,
      inStockOnly: true,
      sortBy: 'soldCount',
      sortOrder: 'DESC',
      page: 2,
      limit: 20,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.validatedSortBy).toBe('soldCount');
  });
});
