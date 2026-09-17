import type { PaginatedData, PaginationQuery } from "./api";
import type { ProductFulfilmentType, ProductGender } from "./product";

export type Currency = "NGN" | "USD";

export type DesignerVerificationLevel =
  | "unverified"
  | "identity_verified"
  | "business_verified";

export type ProductSortField =
  | "createdAt"
  | "basePrice"
  | "ratingAverage"
  | "soldCount";

export type BrandSortField = "name" | "productCount";

export type DesignerSortField =
  | "storeName"
  | "ratingAverage"
  | "productCount"
  | "createdAt";

export interface CategoryPublicSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  iconName: string | null;
  parentId: string | null;
  path: string | null;
  depth: number;
  gender: ProductGender | null;
  position: number;
  /** Denormalized counter — backend synchronization is a future phase. */
  productCount: number;
  isFeatured: boolean;
}

export interface CategoryPublicDetail extends CategoryPublicSummary {
  culturalMeaning: string | null;
  originRegion: string | null;
  occasions: string[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  children: CategoryPublicSummary[];
  breadcrumb: CategoryPublicSummary[];
}

export interface CategoryTreeNode extends CategoryPublicSummary {
  children: CategoryTreeNode[];
}

export interface BrandPublicSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  websiteUrl: string | null;
  countryOfOrigin: string;
  /** Denormalized counter — backend synchronization is a future phase. */
  productCount: number;
  isFeatured: boolean;
}

export interface BrandPublicDetail extends BrandPublicSummary {
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface DesignerPublicSummary {
  id: string;
  storeName: string;
  slug: string;
  bio: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  city: string | null;
  state: string | null;
  verificationLevel: DesignerVerificationLevel;
  ratingAverage: string;
  ratingCount: number;
  /** Denormalized counter — backend synchronization is a future phase. */
  productCount: number;
  averageLeadTimeDays: number;
  isAcceptingOrders: boolean;
  instagramHandle: string | null;
}

export interface DesignerPublicDetail extends DesignerPublicSummary {
  approvedAt: string | null;
}

export interface ProductCardCategory {
  id: string;
  name: string;
  slug: string;
  path: string | null;
}

export interface ProductCardBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface ProductCardDesigner {
  id: string;
  storeName: string;
  slug: string;
  logoUrl: string | null;
  state: string | null;
}

export interface ProductCardImage {
  url: string;
  altText: string | null;
  blurDataUrl: string | null;
}

export interface ProductCard {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  basePrice: number;
  discountPrice: number | null;
  effectivePrice: number;
  currency: Currency;
  gender: ProductGender;
  style: string | null;
  fulfilmentType: ProductFulfilmentType;
  deliveryFee: number;
  locationState: string | null;
  isFeatured: boolean;
  ratingAverage: string;
  ratingCount: number;
  soldCount: number;
  watcherCount: number;
  availableStock: number;
  availableSizes: string[];
  availableColors: string[];
  primaryImage: ProductCardImage | null;
  category: ProductCardCategory;
  brand: ProductCardBrand | null;
  designer: ProductCardDesigner | null;
  createdAt: string;
}

export interface ProductDetailImage {
  id: string;
  url: string;
  altText: string | null;
  position: number;
  isPrimary: boolean;
  blurDataUrl: string | null;
}

export interface ProductDetailVariant {
  id: string;
  sku: string | null;
  size: string;
  color: string;
  colorHex: string | null;
  price: number | null;
  stock: number;
  availableStock: number;
  imageUrl: string | null;
  isActive: boolean;
}

export interface ProductDetail extends Omit<ProductCard, "primaryImage"> {
  description: string | null;
  material: string | null;
  careInstructions: string | null;
  tags: string[];
  isCustomizable: boolean;
  requiresMeasurements: boolean;
  productionDays: number;
  viewCount: number;
  publishedAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  images: ProductDetailImage[];
  variants: ProductDetailVariant[];
}

export interface DesignerPublicDetailResponse {
  designer: DesignerPublicDetail;
  products: PaginatedData<ProductCard>;
}

export interface ProductListQuery extends PaginationQuery {
  q?: string;
  category?: string;
  brand?: string;
  designer?: string;
  gender?: ProductGender;
  style?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sortBy?: ProductSortField;
}

export interface BrandListQuery extends PaginationQuery {
  search?: string;
  featured?: boolean;
  sortBy?: BrandSortField;
}

export interface DesignerListQuery extends PaginationQuery {
  search?: string;
  acceptingOrders?: boolean;
  verificationLevel?: DesignerVerificationLevel;
  sortBy?: DesignerSortField;
}

export type DesignerProductsQuery = PaginationQuery;

export interface FeaturedProductsQuery {
  limit?: number;
}
