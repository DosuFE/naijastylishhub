import type { Currency } from '../../../common/enums/payment.enum';
import type { ProductStatus } from '../../../common/enums/product.enum';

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

export interface AdminProductImageSummary {
  id: string;
  url: string;
  altText: string | null;
  position: number;
  isPrimary: boolean;
  width: number | null;
  height: number | null;
}

export interface AdminProductVariantSummary {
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
  currency: Currency;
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
  images: AdminProductImageSummary[];
  variants: AdminProductVariantSummary[];
}
