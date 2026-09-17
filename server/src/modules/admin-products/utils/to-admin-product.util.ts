import type { User } from '../../users/entities/user.entity';
import type { Brand } from '../../brands/entities/brand.entity';
import type { Category } from '../../categories/entities/category.entity';
import type { Designer } from '../../designers/entities/designer.entity';
import type { Product } from '../../products/entities/product.entity';
import type { ProductImage } from '../../products/entities/product-image.entity';
import type { ProductVariant } from '../../products/entities/product-variant.entity';
import type {
  AdminProductBrandSummary,
  AdminProductCategorySummary,
  AdminProductDesignerSummary,
  AdminProductDetail,
  AdminProductImageSummary,
  AdminProductListItem,
  AdminProductSellerSummary,
  AdminProductVariantSummary,
} from '../types/admin-product.types';

function formatMoney(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return typeof value === 'number' ? value.toFixed(2) : String(value);
}

function toCategorySummary(
  category: Category | null | undefined,
): AdminProductCategorySummary | null {
  if (!category) {
    return null;
  }

  return { id: category.id, name: category.name, slug: category.slug };
}

function toBrandSummary(
  brand: Brand | null | undefined,
): AdminProductBrandSummary | null {
  if (!brand) {
    return null;
  }

  return { id: brand.id, name: brand.name, slug: brand.slug };
}

function toDesignerSummary(
  designer: Designer | null | undefined,
): AdminProductDesignerSummary | null {
  if (!designer) {
    return null;
  }

  return {
    id: designer.id,
    storeName: designer.storeName,
    slug: designer.slug,
  };
}

function toSellerSummary(
  seller: User | null | undefined,
): AdminProductSellerSummary | null {
  if (!seller) {
    return null;
  }

  return {
    id: seller.id,
    firstName: seller.firstName,
    lastName: seller.lastName,
    email: seller.email,
  };
}

function resolvePrimaryImageUrl(
  images: ProductImage[] | undefined,
): string | null {
  if (!images?.length) {
    return null;
  }

  const sorted = [...images].sort((a, b) => a.position - b.position);
  const primary = sorted.find((image) => image.isPrimary) ?? sorted[0];

  return primary.url;
}

function toImageSummary(image: ProductImage): AdminProductImageSummary {
  return {
    id: image.id,
    url: image.url,
    altText: image.altText,
    position: image.position,
    isPrimary: image.isPrimary,
    width: image.width,
    height: image.height,
  };
}

function toVariantSummary(variant: ProductVariant): AdminProductVariantSummary {
  return {
    id: variant.id,
    sku: variant.sku,
    size: variant.size,
    color: variant.color,
    colorHex: variant.colorHex,
    price: formatMoney(variant.price),
    stock: variant.stock,
    reservedStock: variant.reservedStock,
    availableStock: variant.availableStock,
    isActive: variant.isActive,
  };
}

export function toAdminProductListItem(product: Product): AdminProductListItem {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    status: product.status,
    basePrice: formatMoney(product.basePrice) ?? '0.00',
    discountPrice: formatMoney(product.discountPrice),
    currency: product.currency,
    category: toCategorySummary(product.category),
    brand: toBrandSummary(product.brand),
    designer: toDesignerSummary(product.designer),
    seller: toSellerSummary(product.seller),
    totalStock: product.totalStock,
    reservedStock: product.reservedStock,
    primaryImageUrl: resolvePrimaryImageUrl(product.images),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    publishedAt: product.publishedAt?.toISOString() ?? null,
  };
}

export function toAdminProductDetail(product: Product): AdminProductDetail {
  const images = [...(product.images ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const variants = [...(product.variants ?? [])].sort((a, b) =>
    a.size.localeCompare(b.size),
  );

  return {
    ...toAdminProductListItem(product),
    shortDescription: product.shortDescription,
    description: product.description,
    availableSizes: product.availableSizes ?? [],
    availableColors: product.availableColors ?? [],
    tags: product.tags ?? [],
    images: images.map(toImageSummary),
    variants: variants.map(toVariantSummary),
  };
}
