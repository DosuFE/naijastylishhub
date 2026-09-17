import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { ProductDetailContent } from "@/features/catalog/components/product-detail-content";
import { JsonLd } from "@/components/seo/json-ld";
import { loadProductBySlug } from "@/lib/catalog-server-loaders";
import { prefetchProduct } from "@/lib/catalog-prefetch";
import { buildProductStructuredData } from "@/lib/seo/structured-data";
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
    const product = await loadProductBySlug(slug);

    return {
      title: product.metaTitle ?? product.name,
      description:
        product.metaDescription ??
        product.shortDescription ??
        `Shop ${product.name} on NaijaStyleHub`,
      alternates: {
        canonical: `${siteConfig.url}${`/product/${slug}`}`,
      },
    };
  } catch {
    return { title: "Product" };
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const queryClient = getQueryClient();

  await prefetchProduct(queryClient, slug);

  let structuredData = null;

  try {
    const product = await loadProductBySlug(slug);
    structuredData = buildProductStructuredData(product);
  } catch {
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={null}>
        <ProductDetailContent slug={slug} />
      </Suspense>
    </HydrationBoundary>
    </>
  );
}
