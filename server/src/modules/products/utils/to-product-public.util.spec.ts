import { Currency } from '../../../common/enums/payment.enum';
import {
  ProductFulfilmentType,
  ProductGender,
  ProductStatus,
} from '../../../common/enums/product.enum';
import { Category } from '../../categories/entities/category.entity';
import { Product } from '../entities/product.entity';
import { ProductImage } from '../entities/product-image.entity';
import {
  assertProductCardIsPublicSafe,
  toProductCard,
  toProductDetail,
} from './to-product-public.util';

describe('to-product-public.util', () => {
  const category = {
    id: 'cat-1',
    name: 'Agbada',
    slug: 'agbada',
    path: 'men/agbada',
  } as Category;

  const product = {
    id: 'prod-1',
    name: 'Royal Agbada',
    slug: 'royal-agbada',
    shortDescription: 'Ceremonial',
    description: 'Full description',
    basePrice: 78000,
    discountPrice: 65000,
    currency: Currency.NGN,
    status: ProductStatus.ACTIVE,
    gender: ProductGender.MEN,
    style: null,
    fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
    deliveryFee: 2000,
    locationState: 'Lagos',
    isFeatured: true,
    ratingAverage: '4.80',
    ratingCount: 12,
    soldCount: 3,
    watcherCount: 8,
    totalStock: 10,
    reservedStock: 2,
    availableSizes: ['L'],
    availableColors: ['Blue'],
    sellerId: 'seller-1',
    category,
    brand: null,
    designer: null,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    images: [
      {
        id: 'img-1',
        url: 'https://cdn.example.com/a.webp',
        altText: 'Front',
        position: 0,
        isPrimary: true,
        blurDataUrl: null,
      } as ProductImage,
    ],
    variants: [],
    tags: [],
    isCustomizable: false,
    requiresMeasurements: false,
    productionDays: 0,
    viewCount: 10,
    publishedAt: new Date('2025-01-02T00:00:00.000Z'),
    metaTitle: null,
    metaDescription: null,
    effectivePrice: 65000,
    availableStock: 8,
  } as unknown as Product;

  it('maps a product card without internal inventory fields', () => {
    const card = toProductCard(product);

    expect(card.slug).toBe('royal-agbada');
    expect(card.effectivePrice).toBe(65000);
    expect(card.availableStock).toBe(8);
    expect(card.primaryImage?.url).toContain('a.webp');
    assertProductCardIsPublicSafe(card);
  });

  it('prefers the primary flag when choosing the listing image', () => {
    const withSecondaryPrimary = {
      ...product,
      images: [
        {
          id: 'img-secondary',
          url: 'https://cdn.example.com/secondary.webp',
          altText: 'Secondary',
          position: 0,
          isPrimary: false,
          blurDataUrl: null,
        } as ProductImage,
        {
          id: 'img-primary',
          url: 'https://cdn.example.com/primary.webp',
          altText: 'Primary',
          position: 1,
          isPrimary: true,
          blurDataUrl: 'data:image/png;base64,abc',
        } as ProductImage,
      ],
    } as unknown as Product;

    expect(toProductCard(withSecondaryPrimary).primaryImage).toEqual({
      url: 'https://cdn.example.com/primary.webp',
      altText: 'Primary',
      blurDataUrl: 'data:image/png;base64,abc',
    });
  });

  it('falls back to the lowest-position image when no primary is set', () => {
    const withoutPrimary = {
      ...product,
      images: [
        {
          id: 'img-high',
          url: 'https://cdn.example.com/high.webp',
          altText: 'High',
          position: 2,
          isPrimary: false,
          blurDataUrl: null,
        } as ProductImage,
        {
          id: 'img-low',
          url: 'https://cdn.example.com/low.webp',
          altText: 'Low',
          position: 0,
          isPrimary: false,
          blurDataUrl: null,
        } as ProductImage,
      ],
    } as unknown as Product;

    expect(toProductCard(withoutPrimary).primaryImage?.url).toBe(
      'https://cdn.example.com/low.webp',
    );
  });

  it('maps detail variants and images safely', () => {
    const detail = toProductDetail(product);

    expect(detail.description).toBe('Full description');
    expect(JSON.stringify(detail)).not.toContain('sellerId');
    expect(JSON.stringify(detail)).not.toContain('reservedStock');
  });
});
