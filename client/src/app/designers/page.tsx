import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import {
  DesignersDirectory,
  DesignersDirectoryHeaderActions,
} from "@/features/catalog/components/designers-directory";
import {
  DESIGNERS_DIRECTORY_QUERY,
  prefetchDesigners,
} from "@/lib/catalog-prefetch";
import { getQueryClient } from "@/lib/query-client";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Designer storefronts",
  description:
    "Every verified designer storefront on NaijaStyleHub, with ratings and typical lead times.",
  canonicalPath: "/designers",
});

export default async function DesignersPage() {
  const queryClient = getQueryClient();

  await prefetchDesigners(queryClient, DESIGNERS_DIRECTORY_QUERY);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              Designer storefronts
            </h1>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Browse verified designers holding space on the marketplace. Product
              brands are listed separately.
            </p>
          </div>

          <DesignersDirectoryHeaderActions />
        </header>

        <Suspense fallback={null}>
          <DesignersDirectory />
        </Suspense>
      </div>
    </HydrationBoundary>
  );
}
