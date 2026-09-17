import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import {
  BrandsDirectory,
  BrandsDirectoryHeaderActions,
} from "@/features/catalog/components/brands-directory";
import {
  BRANDS_DIRECTORY_QUERY,
  prefetchBrands,
} from "@/lib/catalog-prefetch";
import { getQueryClient } from "@/lib/query-client";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Product brands",
  description:
    "Fashion brands on NaijaStyleHub — browse brand directories and shop products by brand.",
  canonicalPath: "/brands",
});

export default async function BrandsPage() {
  const queryClient = getQueryClient();

  await prefetchBrands(queryClient, BRANDS_DIRECTORY_QUERY);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              Product brands
            </h1>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Fashion brands published on the marketplace. Designer storefronts are
              listed separately under Designers.
            </p>
          </div>

          <BrandsDirectoryHeaderActions />
        </header>

        <Suspense fallback={null}>
          <BrandsDirectory />
        </Suspense>
      </div>
    </HydrationBoundary>
  );
}
