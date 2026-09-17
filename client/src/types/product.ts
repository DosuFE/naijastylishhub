export type ProductStatus = "draft" | "active" | "out_of_stock" | "archived";

export type ProductGender = "men" | "women" | "unisex" | "boys" | "girls";

export type ProductFulfilmentType =
  | "ready_to_wear"
  | "made_to_order"
  | "custom_design";

export interface Category {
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
  productCount: number;
  children?: Category[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  countryOfOrigin: string;
}

export interface DesignerSummary {
  id: string;
  storeName: string;
  slug: string;
  logoUrl: string | null;
  ratingAverage: string;
  ratingCount: number;
  state: string | null;
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string | null;
  position: number;
  isPrimary: boolean;
  blurDataUrl: string | null;
}

export interface ProductVariant {
  id: string;
  sku: string | null;
  size: string;
  color: string;
  colorHex: string | null;
  price: number | null;
  stock: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  basePrice: number;
  discountPrice: number | null;
  currency: string;
  status: ProductStatus;
  gender: ProductGender;
  style: string | null;
  fulfilmentType: ProductFulfilmentType;
  material: string | null;
  availableSizes: string[];
  availableColors: string[];
  tags: string[];
  totalStock: number;
  isFeatured: boolean;
  isCustomizable: boolean;
  requiresMeasurements: boolean;
  productionDays: number;
  ratingAverage: string;
  ratingCount: number;
  soldCount: number;
  category: Category;
  brand: Brand | null;
  designer: DesignerSummary | null;
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
}

export interface ProductFilters {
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
}
