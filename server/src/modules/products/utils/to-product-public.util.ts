import { Category } from '../../categories/entities/category.entity';
import { Brand } from '../../brands/entities/brand.entity';
import { Designer } from '../../designers/entities/designer.entity';
import { Product } from '../entities/product.entity';
import { ProductImage } from '../entities/product-image.entity';
import { ProductVariant } from '../entities/product-variant.entity';
import {
  ProductCard,
  ProductCardBrand,
  ProductCardCategory,
  ProductCardDesigner,
  ProductCardImage,
  ProductDetail,
  ProductDetailImage,
  ProductDetailVariant,
} from '../types/product-public.types';

const pickPrimaryImage = (
  images: ProductImage[] | undefined,
): ProductCardImage | null => {
  if (!images?.length) {
    return null;
  }

  const primary =
    images.find((image) => image.isPrimary) ??
    [...images].sort((left, right) => left.position - right.position)[0];

  return {
    url: primary.url,
    altText: primary.altText,
    blurDataUrl: primary.blurDataUrl,
  };
};

const toProductCardCategory = (category: Category): ProductCardCategory => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  path: category.path,
});

const toProductCardBrand = (brand: Brand): ProductCardBrand => ({
  id: brand.id,
  name: brand.name,
  slug: brand.slug,
  logoUrl: brand.logoUrl,
});

const toProductCardDesigner = (designer: Designer): ProductCardDesigner => ({
  id: designer.id,
  storeName: designer.storeName,
  slug: designer.slug,
  logoUrl: designer.logoUrl,
  state: designer.state,
});

export const toProductCard = (product: Product): ProductCard => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  shortDescription: product.shortDescription,
  basePrice: Number(product.basePrice),
  discountPrice:
    product.discountPrice === null ? null : Number(product.discountPrice),
  effectivePrice: product.effectivePrice,
  currency: product.currency,
  gender: product.gender,
  style: product.style,
  fulfilmentType: product.fulfilmentType,
  deliveryFee: Number(product.deliveryFee),
  locationState: product.locationState,
  isFeatured: product.isFeatured,
  ratingAverage: product.ratingAverage,
  ratingCount: product.ratingCount,
  soldCount: product.soldCount,
  watcherCount: product.watcherCount,
  availableStock: product.availableStock,
  availableSizes: product.availableSizes,
  availableColors: product.availableColors,
  primaryImage: pickPrimaryImage(product.images),
  category: toProductCardCategory(product.category),
  brand: product.brand ? toProductCardBrand(product.brand) : null,
  designer: product.designer ? toProductCardDesigner(product.designer) : null,
  createdAt: product.createdAt,
});

const toProductDetailImage = (image: ProductImage): ProductDetailImage => ({
  id: image.id,
  url: image.url,
  altText: image.altText,
  position: image.position,
  isPrimary: image.isPrimary,
  blurDataUrl: image.blurDataUrl,
});

const toProductDetailVariant = (
  variant: ProductVariant,
): ProductDetailVariant => ({
  id: variant.id,
  sku: variant.sku,
  size: variant.size,
  color: variant.color,
  colorHex: variant.colorHex,
  price: variant.price === null ? null : Number(variant.price),
  stock: variant.stock,
  availableStock: variant.availableStock,
  imageUrl: variant.imageUrl,
  isActive: variant.isActive,
});

export const toProductDetail = (product: Product): ProductDetail => {
  const card = toProductCard(product);

  return {
    ...card,
    description: product.description,
    material: product.material,
    careInstructions: product.careInstructions,
    tags: product.tags,
    isCustomizable: product.isCustomizable,
    requiresMeasurements: product.requiresMeasurements,
    productionDays: product.productionDays,
    viewCount: product.viewCount,
    publishedAt: product.publishedAt,
    metaTitle: product.metaTitle,
    metaDescription: product.metaDescription,
    images: [...(product.images ?? [])]
      .sort((left, right) => left.position - right.position)
      .map(toProductDetailImage),
    variants: [...(product.variants ?? [])]
      .filter((variant) => variant.isActive)
      .map(toProductDetailVariant),
  };
};

/** Ensures public payloads never leak seller or inventory internals. */
export const assertProductCardIsPublicSafe = (payload: unknown): void => {
  const serialized = JSON.stringify(payload);

  for (const forbidden of [
    'sellerId',
    'reservedStock',
    'lowStockThreshold',
    'totalStock',
  ]) {
    if (serialized.includes(`"${forbidden}"`)) {
      throw new Error(`Public product payload leaked ${forbidden}`);
    }
  }
};
