export interface BrandPublicSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  websiteUrl: string | null;
  countryOfOrigin: string;
  productCount: number;
  isFeatured: boolean;
}

export interface BrandPublicDetail extends BrandPublicSummary {
  metaTitle: string | null;
  metaDescription: string | null;
}
