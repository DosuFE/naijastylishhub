import { catalogRoutes } from "@/config/catalog-routes";
import { siteConfig } from "@/config/site";
import {
  buildAbsoluteUrl,
  buildDefaultOgImageUrl,
} from "@/lib/seo/metadata";
import type {
  BrandPublicDetail,
  CategoryPublicDetail,
  DesignerPublicDetail,
  ProductDetail,
} from "@/types/catalog";

export const SCHEMA_ORG_CONTEXT = "https://schema.org";

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export type StructuredDataObject = Record<string, unknown>;

function resolveStructuredDataImageUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  const path = url.startsWith("/") ? url : `/${url}`;
  return buildAbsoluteUrl(path);
}

function resolveProductSku(product: ProductDetail): string | undefined {
  const sku = product.variants.find((variant) => variant.sku)?.sku;
  return sku ?? undefined;
}

function resolveProductAvailability(product: ProductDetail): string {
  return product.availableStock > 0
    ? `${SCHEMA_ORG_CONTEXT}/InStock`
    : `${SCHEMA_ORG_CONTEXT}/OutOfStock`;
}

export function buildWebSiteSchema(): StructuredDataObject {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "WebSite",
    name: siteConfig.name,
    url: buildAbsoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${buildAbsoluteUrl("/search")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildOrganizationSchema(): StructuredDataObject {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "Organization",
    name: siteConfig.name,
    url: buildAbsoluteUrl("/"),
    logo: buildDefaultOgImageUrl(),
  };
}

export function buildGlobalStructuredData(): StructuredDataObject[] {
  return [buildWebSiteSchema(), buildOrganizationSchema()];
}

export function buildBreadcrumbListSchema(
  items: BreadcrumbItem[],
): StructuredDataObject {
  return {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export function buildProductBreadcrumbItems(product: ProductDetail): BreadcrumbItem[] {
  return [
    { name: "Home", path: "/" },
    {
      name: product.category.name,
      path: catalogRoutes.category(product.category.slug),
    },
    {
      name: product.name,
      path: catalogRoutes.product(product.slug),
    },
  ];
}

export function buildCategoryBreadcrumbItems(
  category: CategoryPublicDetail,
): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [
    { name: "Home", path: "/" },
    { name: "Categories", path: catalogRoutes.categories },
  ];

  for (const crumb of category.breadcrumb.slice(0, -1)) {
    items.push({
      name: crumb.name,
      path: catalogRoutes.category(crumb.slug),
    });
  }

  items.push({
    name: category.name,
    path: catalogRoutes.category(category.slug),
  });

  return items;
}

export function buildBrandBreadcrumbItems(brand: BrandPublicDetail): BreadcrumbItem[] {
  return [
    { name: "Home", path: "/" },
    { name: "Product brands", path: catalogRoutes.brands },
    { name: brand.name, path: catalogRoutes.brandStore(brand.slug) },
  ];
}

export function buildDesignerBreadcrumbItems(
  designer: DesignerPublicDetail,
): BreadcrumbItem[] {
  return [
    { name: "Home", path: "/" },
    { name: "Designer storefronts", path: catalogRoutes.designers },
    { name: designer.storeName, path: catalogRoutes.designer(designer.slug) },
  ];
}

export function buildProductSchema(product: ProductDetail): StructuredDataObject {
  const url = buildAbsoluteUrl(catalogRoutes.product(product.slug));
  const description = product.description ?? product.shortDescription ?? undefined;
  const images = product.images
    .map((image) => resolveStructuredDataImageUrl(image.url))
    .filter((imageUrl): imageUrl is string => Boolean(imageUrl));
  const sku = resolveProductSku(product);

  const schema: StructuredDataObject = {
    "@context": SCHEMA_ORG_CONTEXT,
    "@type": "Product",
    name: product.name,
    url,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: product.currency,
      price: product.effectivePrice,
      availability: resolveProductAvailability(product),
    },
  };

  if (description) {
    schema.description = description;
  }

  if (images.length === 1) {
    schema.image = images[0];
  } else if (images.length > 1) {
    schema.image = images;
  }

  if (sku) {
    schema.sku = sku;
  }

  if (product.brand) {
    schema.brand = {
      "@type": "Brand",
      name: product.brand.name,
    };
  }

  if (product.category) {
    schema.category = product.category.name;
  }

  return schema;
}

export function buildProductStructuredData(
  product: ProductDetail,
): StructuredDataObject[] {
  return [
    buildProductSchema(product),
    buildBreadcrumbListSchema(buildProductBreadcrumbItems(product)),
  ];
}

export function buildCategoryStructuredData(
  category: CategoryPublicDetail,
): StructuredDataObject {
  return buildBreadcrumbListSchema(buildCategoryBreadcrumbItems(category));
}

export function buildBrandStructuredData(
  brand: BrandPublicDetail,
): StructuredDataObject {
  return buildBreadcrumbListSchema(buildBrandBreadcrumbItems(brand));
}

export function buildDesignerStructuredData(
  designer: DesignerPublicDetail,
): StructuredDataObject {
  return buildBreadcrumbListSchema(buildDesignerBreadcrumbItems(designer));
}
