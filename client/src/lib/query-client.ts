import { QueryClient, isServer } from "@tanstack/react-query";

import type {
  BrandListQuery,
  DesignerListQuery,
  DesignerProductsQuery,
  FeaturedProductsQuery,
  ProductListQuery,
} from "@/types/catalog";

import type { AdminProductListQuery } from "@/types/admin-product";
import type { OrderListQuery } from "@/types/order";

import { ApiError } from "./api-client";
import { stableCatalogParams } from "./catalog-query";
import { stableAdminProductParams } from "./admin-product-query";
import { stableOrderParams } from "./order-query";

/**
 * Cache lifetimes follow the strategy in the architecture doc:
 * categories are near-static, products change slowly, cart and orders are
 * volatile and are given their own overrides at the hook level.
 */
export const STALE_TIME = {
  categories: 1000 * 60 * 60,
  brands: 1000 * 60 * 30,
  designers: 1000 * 60 * 5,
  products: 1000 * 60 * 5,
  profile: 1000 * 60 * 2,
  cart: 1000 * 30,
  orders: 1000 * 30,
  adminProducts: 1000 * 30,
} as const;

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME.products,
        gcTime: 1000 * 60 * 30,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          // Retrying a 4xx just repeats a request the server already refused.
          if (error instanceof ApiError && error.statusCode < 500) {
            return false;
          }

          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  // A fresh client per server render prevents one user's data leaking into
  // another's; the browser keeps a single long-lived client.
  if (isServer) {
    return makeQueryClient();
  }

  browserQueryClient ??= makeQueryClient();

  return browserQueryClient;
}

export const queryKeys = {
  auth: {
    profile: ["auth", "profile"] as const,
    sessions: ["auth", "sessions"] as const,
    verifyEmail: (token: string) => ["auth", "verify-email", token] as const,
  },
  catalog: {
    categories: ["catalog", "categories"] as const,
    categoryTree: ["catalog", "categories", "tree"] as const,
    category: (slug: string) => ["catalog", "category", slug] as const,
    brands: (params: BrandListQuery = {}) =>
      ["catalog", "brands", stableCatalogParams(params)] as const,
    brand: (slug: string) => ["catalog", "brand", slug] as const,
    designers: (params: DesignerListQuery = {}) =>
      ["catalog", "designers", stableCatalogParams(params)] as const,
    designer: (slug: string, params: DesignerProductsQuery = {}) =>
      [
        "catalog",
        "designer",
        slug,
        stableCatalogParams(params),
      ] as const,
    products: (params: ProductListQuery = {}) =>
      ["catalog", "products", stableCatalogParams(params)] as const,
    product: (slug: string) => ["catalog", "product", slug] as const,
    featuredProducts: (params: FeaturedProductsQuery = {}) =>
      [
        "catalog",
        "products",
        "featured",
        stableCatalogParams(params),
      ] as const,
  },
  cart: ["cart"] as const,
  addresses: {
    all: ["addresses"] as const,
  },
  /** Inline notice when post-login cart merge fails (auth still succeeds). */
  cartSyncNotice: ["cart", "sync-notice"] as const,
  wishlist: ["wishlist"] as const,
  orders: {
    all: ["orders"] as const,
    list: (params: OrderListQuery = {}) =>
      ["orders", "list", stableOrderParams(params)] as const,
    detail: (orderNumber: string) => ["orders", orderNumber] as const,
  },
  adminOrders: {
    all: ["admin-orders"] as const,
    list: (params: OrderListQuery = {}) =>
      ["admin-orders", "list", stableOrderParams(params)] as const,
    detail: (orderNumber: string) => ["admin-orders", orderNumber] as const,
  },
  adminProducts: {
    all: ["admin-products"] as const,
    list: (params: AdminProductListQuery = {}) =>
      ["admin-products", "list", stableAdminProductParams(params)] as const,
    detail: (productId: string) => ["admin-products", productId] as const,
  },
  adminUsers: {
    list: (params: { page?: number; limit?: number } = {}) =>
      ["admin-users", "list", stableAdminProductParams(params)] as const,
  },
  payments: {
    status: (reference: string) => ["payments", "status", reference] as const,
  },
} as const;
