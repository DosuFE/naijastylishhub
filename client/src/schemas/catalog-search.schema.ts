import { z } from "zod";

import type { ProductGender } from "@/types/product";
import type {
  ProductListQuery,
  ProductSortField,
} from "@/types/catalog";

export const PRODUCT_GENDERS = [
  "men",
  "women",
  "unisex",
  "boys",
  "girls",
] as const satisfies readonly ProductGender[];

export const PRODUCT_SORT_FIELDS = [
  "createdAt",
  "basePrice",
  "ratingAverage",
  "soldCount",
] as const satisfies readonly ProductSortField[];

export const SORT_ORDERS = ["ASC", "DESC"] as const;

export const FASHION_STYLES = [
  "agbada",
  "kaftan",
  "senator",
  "dashiki",
  "isiagu",
  "iro_and_buba",
  "boubou",
  "aso_oke",
  "skirt_and_blouse",
  "gele",
  "ankara",
  "lace",
  "adire",
  "guinea_brocade",
  "suit",
  "shirt",
  "trousers",
  "gown",
  "dress",
  "tshirt",
  "jeans",
  "activewear",
  "abaya",
  "hijab",
  "shoes",
  "bag",
  "cap",
  "jewelry",
  "accessory",
  "fabric",
] as const;

export type FashionStyleValue = (typeof FASHION_STYLES)[number];

const optionalBoolean = z.preprocess((value) => {
  if (value === "true" || value === true) {
    return true;
  }

  if (value === "false" || value === false) {
    return false;
  }

  return undefined;
}, z.boolean().optional());

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === "") {
      return undefined;
    }

    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : undefined;
  }, schema.optional());

export const catalogSearchParamsSchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(140).optional(),
  brand: z.string().trim().max(140).optional(),
  designer: z.string().trim().max(170).optional(),
  gender: z.enum(PRODUCT_GENDERS).optional(),
  style: z.enum(FASHION_STYLES).optional(),
  size: z.string().trim().max(40).optional(),
  color: z.string().trim().max(60).optional(),
  minPrice: optionalNumber(z.number().min(0)),
  maxPrice: optionalNumber(z.number().min(0)),
  minRating: optionalNumber(z.number().min(0).max(5)),
  inStockOnly: optionalBoolean,
  sortBy: z.enum(PRODUCT_SORT_FIELDS).optional(),
  sortOrder: z.enum(SORT_ORDERS).optional(),
  page: optionalNumber(z.number().int().min(1)).default(1),
  limit: optionalNumber(z.number().int().min(1).max(48)).default(24),
});

export type CatalogSearchParams = z.infer<typeof catalogSearchParamsSchema>;

export const DEFAULT_CATALOG_SEARCH: CatalogSearchParams = {
  page: 1,
  limit: 24,
};

export function parseCatalogSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): CatalogSearchParams {
  const raw =
    input instanceof URLSearchParams
      ? Object.fromEntries(input.entries())
      : Object.fromEntries(
          Object.entries(input).flatMap(([key, value]) => {
            if (value === undefined) {
              return [];
            }

            return [[key, Array.isArray(value) ? value[0] : value]];
          }),
        );

  const parsed = catalogSearchParamsSchema.safeParse(raw);

  if (parsed.success) {
    return parsed.data;
  }

  return { ...DEFAULT_CATALOG_SEARCH };
}

export function catalogSearchParamsToProductQuery(
  params: CatalogSearchParams,
): ProductListQuery {
  return {
    q: params.q,
    category: params.category,
    brand: params.brand,
    designer: params.designer,
    gender: params.gender,
    style: params.style,
    size: params.size,
    color: params.color,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    minRating: params.minRating,
    inStockOnly: params.inStockOnly,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    page: params.page,
    limit: params.limit,
  };
}

export function buildCatalogSearchUrl(
  params: Partial<CatalogSearchParams>,
  basePath = "/search",
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      (key === "page" && value === 1) ||
      (key === "limit" && value === DEFAULT_CATALOG_SEARCH.limit)
    ) {
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();

  return query ? `${basePath}?${query}` : basePath;
}

export function hasActiveCatalogFilters(
  params: CatalogSearchParams,
): boolean {
  return Boolean(
    params.q ||
      params.category ||
      params.brand ||
      params.designer ||
      params.gender ||
      params.style ||
      params.size ||
      params.color ||
      params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      params.minRating !== undefined ||
      params.inStockOnly,
  );
}

export const fashionStyleLabels: Record<FashionStyleValue, string> = {
  agbada: "Agbada",
  kaftan: "Kaftan",
  senator: "Senator",
  dashiki: "Dashiki",
  isiagu: "Isiagu",
  iro_and_buba: "Iro and Buba",
  boubou: "Boubou",
  aso_oke: "Aso Oke",
  skirt_and_blouse: "Skirt and Blouse",
  gele: "Gele",
  ankara: "Ankara",
  lace: "Lace",
  adire: "Adire",
  guinea_brocade: "Guinea Brocade",
  suit: "Suit",
  shirt: "Shirt",
  trousers: "Trousers",
  gown: "Gown",
  dress: "Dress",
  tshirt: "T-shirt",
  jeans: "Jeans",
  activewear: "Activewear",
  abaya: "Abaya",
  hijab: "Hijab",
  shoes: "Shoes",
  bag: "Bag",
  cap: "Cap",
  jewelry: "Jewelry",
  accessory: "Accessory",
  fabric: "Fabric",
};

export const productSortLabels: Record<ProductSortField, string> = {
  createdAt: "Newest",
  basePrice: "Price",
  ratingAverage: "Rating",
  soldCount: "Best selling",
};
