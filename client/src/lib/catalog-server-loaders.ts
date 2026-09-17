import { cache } from "react";

import { catalogService } from "@/services/catalog.service";
import type { DesignerProductsQuery } from "@/types/catalog";

/** Page-1 designer params used by metadata (canonical, pagination-independent). */
export const DESIGNER_METADATA_PRODUCTS_QUERY = {
  page: 1,
  limit: 12,
} as const satisfies DesignerProductsQuery;

export const loadProductBySlug = cache((slug: string) =>
  catalogService.getProductBySlug(slug),
);

export const loadCategoryBySlug = cache((slug: string) =>
  catalogService.getCategoryBySlug(slug),
);

export const loadBrandBySlug = cache((slug: string) =>
  catalogService.getBrandBySlug(slug),
);

export const loadDesignerBySlug = cache(
  (slug: string, params: DesignerProductsQuery = {}) =>
    catalogService.getDesignerBySlug(slug, params),
);
