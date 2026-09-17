import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { CategoryPageContent } from "@/features/catalog/components/category-page-content";
import { JsonLd } from "@/components/seo/json-ld";
import {
  prefetchCategory,
  prefetchCategoryPageProducts,
} from "@/lib/catalog-prefetch";
import { loadCategoryBySlug } from "@/lib/catalog-server-loaders";
import { buildCategoryStructuredData } from "@/lib/seo/structured-data";
import { getQueryClient, queryKeys } from "@/lib/query-client";
import { siteConfig } from "@/config/site";
import type { CategoryPublicDetail } from "@/types/catalog";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const category = await loadCategoryBySlug(slug);

    return {
      title: category.metaTitle ?? category.name,
      description:
        category.metaDescription ??
        category.description ??
        `Shop ${category.name} on NaijaStyleHub`,
      alternates: {
        canonical: `${siteConfig.url}/c/${slug}`,
      },
    };
  } catch {
    return { title: "Category" };
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const queryClient = getQueryClient();

  await prefetchCategory(queryClient, slug);

  const category = queryClient.getQueryData<CategoryPublicDetail>(
    queryKeys.catalog.category(slug),
  );

  if (category) {
    await prefetchCategoryPageProducts(queryClient, slug, category);
  }

  let structuredData = null;

  try {
    const categoryForSchema = await loadCategoryBySlug(slug);
    structuredData = buildCategoryStructuredData(categoryForSchema);
  } catch {
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={null}>
          <CategoryPageContent slug={slug} />
        </Suspense>
      </HydrationBoundary>
    </>
  );
}
