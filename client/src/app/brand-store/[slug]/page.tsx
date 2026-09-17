import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { BrandDetailContent } from "@/features/catalog/components/brand-detail-content";
import { JsonLd } from "@/components/seo/json-ld";
import {
  prefetchBrand,
  prefetchBrandPageProducts,
} from "@/lib/catalog-prefetch";
import { loadBrandBySlug } from "@/lib/catalog-server-loaders";
import { buildBrandStructuredData } from "@/lib/seo/structured-data";
import { getQueryClient } from "@/lib/query-client";
import { siteConfig } from "@/config/site";

type Params = { slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const brand = await loadBrandBySlug(slug);

    return {
      title: brand.metaTitle ?? brand.name,
      description:
        brand.metaDescription ??
        brand.description ??
        `Shop ${brand.name} on NaijaStyleHub`,
      alternates: {
        canonical: `${siteConfig.url}/brand-store/${slug}`,
      },
    };
  } catch {
    return { title: "Brand" };
  }
}

export default async function BrandStorePage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const queryClient = getQueryClient();

  await Promise.all([
    prefetchBrand(queryClient, slug),
    prefetchBrandPageProducts(queryClient, slug),
  ]);

  let structuredData = null;

  try {
    const brand = await loadBrandBySlug(slug);
    structuredData = buildBrandStructuredData(brand);
  } catch {
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={null}>
          <BrandDetailContent slug={slug} />
        </Suspense>
      </HydrationBoundary>
    </>
  );
}
