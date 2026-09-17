import { Brand } from '../entities/brand.entity';
import {
  assertBrandPublicIsSafe,
  toBrandPublicDetail,
  toBrandPublicSummary,
} from './to-brand-public.util';

describe('to-brand-public.util (Phase 2.2.12.4.4)', () => {
  const brand = {
    id: 'brand-1',
    name: 'Swiss Voile',
    slug: 'swiss-voile',
    description: 'Premium lace',
    logoUrl: null,
    bannerUrl: null,
    websiteUrl: null,
    countryOfOrigin: 'Switzerland',
    productCount: 12,
    isFeatured: true,
    isActive: true,
    metaTitle: null,
    metaDescription: null,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Brand;

  it('maps public brand fields without internal lifecycle data', () => {
    const summary = toBrandPublicSummary(brand);
    const detail = toBrandPublicDetail(brand);

    expect(summary.name).toBe('Swiss Voile');
    expect(summary.productCount).toBe(12);
    expect(summary).not.toHaveProperty('isActive');
    expect(detail).not.toHaveProperty('deletedAt');

    expect(() => assertBrandPublicIsSafe(summary)).not.toThrow();
    expect(() => assertBrandPublicIsSafe(detail)).not.toThrow();
  });

  it('detects forbidden internal fields in brand payloads', () => {
    expect(() =>
      assertBrandPublicIsSafe({
        ...toBrandPublicSummary(brand),
        isActive: false,
      }),
    ).toThrow(/isActive/);
  });
});
