import { Currency } from '../../../common/enums/payment.enum';
import {
  FashionStyle,
  ProductFulfilmentType,
  ProductGender,
} from '../../../common/enums/product.enum';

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
  style: FashionStyle | null;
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
  createdAt: Date;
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

export interface ProductDetail extends Omit<ProductCard, 'primaryImage'> {
  description: string | null;
  material: string | null;
  careInstructions: string | null;
  tags: string[];
  isCustomizable: boolean;
  requiresMeasurements: boolean;
  productionDays: number;
  viewCount: number;
  publishedAt: Date | null;
  metaTitle: string | null;
  metaDescription: string | null;
  images: ProductDetailImage[];
  variants: ProductDetailVariant[];
}
