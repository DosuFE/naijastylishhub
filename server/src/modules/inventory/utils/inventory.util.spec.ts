import { ProductFulfilmentType } from '../../../common/enums/product.enum';
import { isInventoryConstrained, sortByVariantId } from './inventory.util';

describe('inventory.util', () => {
  it('treats only ready-to-wear products as inventory constrained', () => {
    expect(isInventoryConstrained(ProductFulfilmentType.READY_TO_WEAR)).toBe(
      true,
    );
    expect(isInventoryConstrained(ProductFulfilmentType.MADE_TO_ORDER)).toBe(
      false,
    );
    expect(isInventoryConstrained(ProductFulfilmentType.CUSTOM_DESIGN)).toBe(
      false,
    );
  });

  it('sorts variant operations deterministically by variant id', () => {
    const sorted = sortByVariantId([
      { variantId: '00000000-0000-4000-8000-000000000003' },
      { variantId: '00000000-0000-4000-8000-000000000001' },
      { variantId: '00000000-0000-4000-8000-000000000002' },
    ]);

    expect(sorted.map((item) => item.variantId)).toEqual([
      '00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000003',
    ]);
  });
});
