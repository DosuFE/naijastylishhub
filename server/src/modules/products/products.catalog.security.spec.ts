import { Currency } from '../../common/enums/payment.enum';
import {
  ProductFulfilmentType,
  ProductGender,
  ProductStatus,
} from '../../common/enums/product.enum';
import { Category } from '../categories/entities/category.entity';
import { Product } from './entities/product.entity';
import {
  assertProductCardIsPublicSafe,
  toProductCard,
  toProductDetail,
} from './utils/to-product-public.util';

describe('Catalog public payload safety (Phase 2.2.12.2)', () => {
  const product = {
    id: 'prod-1',
    name: 'Test',
    slug: 'test',
    shortDescription: null,
    description: null,
    basePrice: 1000,
    discountPrice: null,
    currency: Currency.NGN,
    status: ProductStatus.ACTIVE,
    gender: ProductGender.UNISEX,
    style: null,
    fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
    deliveryFee: 0,
    locationState: null,
    isFeatured: false,
    ratingAverage: '0',
    ratingCount: 0,
    soldCount: 0,
    watcherCount: 0,
    totalStock: 5,
    reservedStock: 1,
    availableSizes: [],
    availableColors: [],
    sellerId: 'hidden-seller',
    category: {
      id: 'cat',
      name: 'Fabrics',
      slug: 'fabrics',
      path: 'unisex/fabrics',
    } as Category,
    brand: null,
    designer: null,
    createdAt: new Date(),
    images: [],
    variants: [],
    tags: [],
    isCustomizable: false,
    requiresMeasurements: false,
    productionDays: 0,
    viewCount: 0,
    publishedAt: null,
    metaTitle: null,
    metaDescription: null,
    get effectivePrice() {
      return this.basePrice;
    },
    get availableStock() {
      return Math.max(this.totalStock - this.reservedStock, 0);
    },
  } as unknown as Product;

  it('never exposes seller or reserved inventory fields in public mappers', () => {
    const card = toProductCard(product);
    const detail = toProductDetail(product);

    assertProductCardIsPublicSafe(card);
    expect(JSON.stringify(detail)).not.toContain('sellerId');
    expect(JSON.stringify(detail)).not.toContain('reservedStock');
    expect(JSON.stringify(detail)).not.toContain('totalStock');
  });
});
