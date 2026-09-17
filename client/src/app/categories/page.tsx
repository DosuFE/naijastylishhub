import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoriesDirectory } from "@/features/catalog/components/categories-directory";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "All categories",
  description:
    "Every category on NaijaStyleHub — men's, women's and unisex Nigerian fashion, with what each style means and when it is worn.",
  canonicalPath: "/categories",
});

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <header className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          All categories
        </h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Nigerian dress is not decorative. Each style below carries its own
          meaning — who traditionally wears it, and what it says about them — so
          every category page explains the piece before it sells it.
        </p>
      </header>

      <Suspense fallback={null}>
        <CategoriesDirectory />
      </Suspense>
    </div>
  );
}
