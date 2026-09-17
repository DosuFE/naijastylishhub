export const BENCHMARK_CONFIG = {
  PRODUCT_COUNT: 100_000,
  CATEGORY_COUNT: 800,
  BRAND_COUNT: 500,
  DESIGNER_COUNT: 1_000,
  APPROVED_DESIGNER_RATIO: 0.8,
  PRODUCT_BATCH_SIZE: 1_000,
  VARIANT_BATCH_SIZE: 2_000,
  IMAGE_BATCH_SIZE: 5_000,
  /** Target average images per product (~350k total at 100k products). */
  IMAGES_PER_PRODUCT: { min: 1, max: 5, mode: 3 },
  /** Target average variants per product (~300k total). */
  VARIANTS_PER_PRODUCT: { min: 1, max: 5, mode: 3 },
  STATUS_WEIGHTS: {
    active: 0.85,
    draft: 0.08,
    out_of_stock: 0.05,
    archived: 0.02,
  } as const,
  FEATURED_ACTIVE_RATIO: 0.05,
  MEN_SUBTREE_PRODUCT_RATIO: 0.4,
  BRAND_ASSIGNMENT_RATIO: 0.7,
  DESIGNER_ASSIGNMENT_RATIO: 0.9,
  SEARCH_TERMS: {
    common: 'agbada',
    moderate: 'ankara',
    rare: 'hp84-rare-brocade',
  },
} as const;

export type BenchmarkAnchors = {
  seededAt: string;
  menCategory: { id: string; slug: string; path: string };
  leafCategory: { id: string; slug: string; path: string; productCount: number };
  topBrand: { id: string; slug: string; productCount: number };
  topDesigner: { id: string; slug: string; productCount: number };
  searchTerms: typeof BENCHMARK_CONFIG.SEARCH_TERMS;
  counts: {
    categories: number;
    brands: number;
    designers: number;
    products: number;
    productImages: number;
    productVariants: number;
  };
};
