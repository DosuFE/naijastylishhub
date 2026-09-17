import type { PaginatedData, PaginationQuery } from "./api";
import type {
  ProductFulfilmentType,
  ProductGender,
  ProductStatus,
} from "./product";

export type AdminProductCurrency = "NGN" | "USD";

export interface AdminProductCategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductBrandSummary {
  id: string;
  name: string;
  slug: string;
}

export interface AdminProductDesignerSummary {
  id: string;
  storeName: string;
  slug: string;
}

export interface AdminProductSellerSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
}

export interface AdminProductImage {
  id: string;
  url: string;
  altText: string | null;
  position: number;
  isPrimary: boolean;
  width: number | null;
  height: number | null;
}

export interface AdminProductVariant {
  id: string;
  sku: string | null;
  size: string;
  color: string;
  colorHex: string | null;
  price: string | null;
  stock: number;
  reservedStock: number;
  availableStock: number;
  isActive: boolean;
}

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  status: ProductStatus;
  basePrice: string;
  discountPrice: string | null;
  currency: AdminProductCurrency;
  category: AdminProductCategorySummary | null;
  brand: AdminProductBrandSummary | null;
  designer: AdminProductDesignerSummary | null;
  seller: AdminProductSellerSummary | null;
  totalStock: number;
  reservedStock: number;
  primaryImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

export interface AdminProductDetail extends AdminProductListItem {
  shortDescription: string | null;
  description: string | null;
  availableSizes: string[];
  availableColors: string[];
  tags: string[];
  images: AdminProductImage[];
  variants: AdminProductVariant[];
}

export type AdminProductListResult = PaginatedData<AdminProductListItem>;

export interface AdminProductListQuery extends PaginationQuery {
  status?: ProductStatus;
  search?: string;
  categoryId?: string;
  brandId?: string;
  designerId?: string;
  sellerUserId?: string;
}

export interface AdminProductVariantInput {
  size?: string;
  color?: string;
  colorHex?: string;
  price?: number;
  stock: number;
  weightGrams?: number;
}

export interface CreateAdminProductPayload {
  sellerUserId: string;
  name: string;
  shortDescription?: string;
  description?: string;
  basePrice: number;
  discountPrice?: number;
  categoryId: string;
  brandId?: string;
  gender?: ProductGender;
  style?: string;
  fulfilmentType?: ProductFulfilmentType;
  material?: string;
  careInstructions?: string;
  deliveryFee?: number;
  locationState?: string;
  productionDays?: number;
  isCustomizable?: boolean;
  requiresMeasurements?: boolean;
  tags?: string[];
  variants?: AdminProductVariantInput[];
}

export type UpdateAdminProductPayload = Partial<
  Omit<CreateAdminProductPayload, "sellerUserId">
>;
