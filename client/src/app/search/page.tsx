import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { SearchResultsContent } from "@/features/catalog/components/search-results-content";
import {
  prefetchDefaultSearchResults,
  prefetchSearchResults,
} from "@/lib/catalog-prefetch";
import { getQueryClient } from "@/lib/query-client";
import { buildSearchPageMetadata } from "@/lib/seo/search-metadata";

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  return buildSearchPageMetadata(await searchParams);
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = await searchParams;
  const urlSearchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(resolvedSearchParams)) {
    if (value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        urlSearchParams.append(key, entry);
      }
      continue;
    }

    urlSearchParams.set(key, value);
  }

  const queryClient = getQueryClient();

  if (urlSearchParams.toString()) {
    await prefetchSearchResults(queryClient, urlSearchParams);
  } else {
    await prefetchDefaultSearchResults(queryClient);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={null}>
        <SearchResultsContent />
      </Suspense>
    </HydrationBoundary>
  );
}
