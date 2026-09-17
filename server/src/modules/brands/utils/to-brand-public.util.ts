import { Brand } from '../entities/brand.entity';
import {
  BrandPublicDetail,
  BrandPublicSummary,
} from '../types/brand-public.types';

export const toBrandPublicSummary = (brand: Brand): BrandPublicSummary => ({
  id: brand.id,
  name: brand.name,
  slug: brand.slug,
  description: brand.description,
  logoUrl: brand.logoUrl,
  bannerUrl: brand.bannerUrl,
  websiteUrl: brand.websiteUrl,
  countryOfOrigin: brand.countryOfOrigin,
  productCount: brand.productCount,
  isFeatured: brand.isFeatured,
});

export const toBrandPublicDetail = (brand: Brand): BrandPublicDetail => ({
  ...toBrandPublicSummary(brand),
  metaTitle: brand.metaTitle,
  metaDescription: brand.metaDescription,
});

/** Ensures public brand payloads never leak internal lifecycle fields. */
export const assertBrandPublicIsSafe = (payload: unknown): void => {
  const serialized = JSON.stringify(payload);

  for (const forbidden of [
    'isActive',
    'deletedAt',
    'createdAt',
    'updatedAt',
    'sellerId',
  ]) {
    if (serialized.includes(`"${forbidden}"`)) {
      throw new Error(`Public brand payload leaked ${forbidden}`);
    }
  }
};
