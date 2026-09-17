import type { MetadataRoute } from "next";

import { catalogRoutes } from "@/config/catalog-routes";
import { storePlans } from "@/config/store-plans";
import { buildAbsoluteUrl, buildSellPlanCanonicalPath } from "@/lib/seo/metadata";
import { catalogService } from "@/services/catalog.service";
import type { PaginatedData } from "@/types/api";
import type {
  BrandPublicSummary,
  CategoryPublicSummary,
  DesignerPublicSummary,
  ProductCard,
} from "@/types/catalog";

import {
  isSitemapCatalogUnavailableError,
  warnSitemapCatalogFallback,
} from "@/lib/seo/sitemap-catalog-errors";

/** Matches the NestJS catalog API maximum page size. */
export const SITEMAP_PAGE_SIZE = 100;

/** Safety guard for unbounded pagination loops (100 x 500 = 50,000 URLs). */
export const SITEMAP_MAX_PAGES = 500;

export const STATIC_SITEMAP_PATHS = [
  "/",
  "/search",
  "/brands",
  "/designers",
  "/categories",
  "/sell",
] as const;

export type SitemapCatalogData = {
  products: ProductCard[];
  categories: CategoryPublicSummary[];
  brands: BrandPublicSummary[];
  designers: DesignerPublicSummary[];
};

export type SitemapEntryInput = {
  path: string;
  lastModified?: Date;
};

function isValidSlug(slug: string | null | undefined): slug is string {
  return typeof slug === "string" && slug.trim().length > 0;
}

export function toSitemapAbsoluteUrl(path: string): string {
  if (path.includes("?") || path.includes("#")) {
    throw new Error(`Sitemap URLs must not contain query strings: ${path}`);
  }

  const url = buildAbsoluteUrl(path);

  if (url.includes("?")) {
    throw new Error(`Sitemap URLs must not contain query strings: ${url}`);
  }

  return url;
}

export function resolveProductLastModified(
  product: Pick<ProductCard, "createdAt">,
): Date | undefined {
  const timestamp = product.createdAt;

  if (!timestamp) {
    return undefined;
  }

  const parsed = new Date(timestamp);

  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function buildStaticSitemapEntries(): MetadataRoute.Sitemap {
  const staticEntries: SitemapEntryInput[] = [
    ...STATIC_SITEMAP_PATHS.map((path) => ({ path })),
    ...storePlans.map((plan) => ({
      path: buildSellPlanCanonicalPath(plan.slug),
    })),
  ];

  return staticEntries.map((entry) => ({
    url: toSitemapAbsoluteUrl(entry.path),
    ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
  }));
}

export function buildProductSitemapEntries(
  products: ProductCard[],
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return products.flatMap((product) => {
    if (!isValidSlug(product.slug) || seen.has(product.slug)) {
      return [];
    }

    seen.add(product.slug);

    const lastModified = resolveProductLastModified(product);

    return [
      {
        url: toSitemapAbsoluteUrl(catalogRoutes.product(product.slug)),
        ...(lastModified ? { lastModified } : {}),
      },
    ];
  });
}

export function buildCategorySitemapEntries(
  categories: CategoryPublicSummary[],
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return categories.flatMap((category) => {
    if (!isValidSlug(category.slug) || seen.has(category.slug)) {
      return [];
    }

    seen.add(category.slug);

    return [
      {
        url: toSitemapAbsoluteUrl(catalogRoutes.category(category.slug)),
      },
    ];
  });
}

export function buildBrandSitemapEntries(
  brands: BrandPublicSummary[],
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return brands.flatMap((brand) => {
    if (!isValidSlug(brand.slug) || seen.has(brand.slug)) {
      return [];
    }

    seen.add(brand.slug);

    return [
      {
        url: toSitemapAbsoluteUrl(catalogRoutes.brandStore(brand.slug)),
      },
    ];
  });
}

export function buildDesignerSitemapEntries(
  designers: DesignerPublicSummary[],
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return designers.flatMap((designer) => {
    if (!isValidSlug(designer.slug) || seen.has(designer.slug)) {
      return [];
    }

    seen.add(designer.slug);

    return [
      {
        url: toSitemapAbsoluteUrl(catalogRoutes.designer(designer.slug)),
      },
    ];
  });
}

export function dedupeSitemapEntries(
  entries: MetadataRoute.Sitemap,
): MetadataRoute.Sitemap {
  const seen = new Set<string>();

  return entries.filter((entry) => {
    if (seen.has(entry.url)) {
      return false;
    }

    seen.add(entry.url);
    return true;
  });
}

export function buildSitemapFromCatalog(
  data: SitemapCatalogData,
): MetadataRoute.Sitemap {
  return dedupeSitemapEntries([
    ...buildStaticSitemapEntries(),
    ...buildProductSitemapEntries(data.products),
    ...buildCategorySitemapEntries(data.categories),
    ...buildBrandSitemapEntries(data.brands),
    ...buildDesignerSitemapEntries(data.designers),
  ]);
}

export async function fetchAllPaginatedItems<T>(
  fetchPage: (page: number, limit: number) => Promise<PaginatedData<T>>,
  pageSize = SITEMAP_PAGE_SIZE,
  maxPages = SITEMAP_MAX_PAGES,
): Promise<T[]> {
  const items: T[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const result = await fetchPage(page, pageSize);
    items.push(...result.items);

    if (result.items.length < pageSize || !result.meta.hasNextPage) {
      break;
    }
  }

  return items;
}

export async function fetchSitemapCatalogData(): Promise<SitemapCatalogData> {
  const [products, categories, brands, designers] = await Promise.all([
    fetchAllPaginatedItems((page, limit) =>
      catalogService.getProducts({ page, limit }),
    ),
    catalogService.getCategories(),
    fetchAllPaginatedItems((page, limit) =>
      catalogService.getBrands({ page, limit }),
    ),
    fetchAllPaginatedItems((page, limit) =>
      catalogService.getDesigners({ page, limit }),
    ),
  ]);

  return { products, categories, brands, designers };
}

export async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const catalogData = await fetchSitemapCatalogData();
    return buildSitemapFromCatalog(catalogData);
  } catch (error) {
    if (!isSitemapCatalogUnavailableError(error)) {
      throw error;
    }

    warnSitemapCatalogFallback("Catalog API unavailable during sitemap generation.");
    return buildStaticSitemapEntries();
  }
}
