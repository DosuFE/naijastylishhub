import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { DesignerStorefrontContent } from "@/features/catalog/components/designer-storefront-content";
import { JsonLd } from "@/components/seo/json-ld";
import { prefetchDesigner } from "@/lib/catalog-prefetch";
import {
  DESIGNER_METADATA_PRODUCTS_QUERY,
  loadDesignerBySlug,
} from "@/lib/catalog-server-loaders";
import { buildDesignerStructuredData } from "@/lib/seo/structured-data";
import { getQueryClient } from "@/lib/query-client";
import { siteConfig } from "@/config/site";

type Params = { slug: string };

type SearchParams = Record<string, string | string[] | undefined>;

const DESIGNER_STOREFRONT_PRODUCTS_LIMIT = 12;

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { designer } = await loadDesignerBySlug(
      slug,
      DESIGNER_METADATA_PRODUCTS_QUERY,
    );

    return {
      title: designer.storeName,
      description:
        designer.bio ?? `Shop ${designer.storeName} on NaijaStyleHub`,
      alternates: {
        canonical: `${siteConfig.url}/designer/${slug}`,
      },
    };
  } catch {
    return { title: "Designer storefront" };
  }
}

export default async function DesignerStorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const page = Math.max(
    1,
    Number(
      Array.isArray(resolvedSearchParams.page)
        ? resolvedSearchParams.page[0]
        : resolvedSearchParams.page ?? "1",
    ) || 1,
  );
  const designerProductsParams = {
    page,
    limit: DESIGNER_STOREFRONT_PRODUCTS_LIMIT,
  } as const;

  const queryClient = getQueryClient();

  await prefetchDesigner(queryClient, slug, designerProductsParams);

  let structuredData = null;

  try {
    const { designer } = await loadDesignerBySlug(slug, designerProductsParams);
    structuredData = buildDesignerStructuredData(designer);
  } catch {
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={null}>
        <DesignerStorefrontContent slug={slug} />
      </Suspense>
    </HydrationBoundary>
    </>
  );
}
