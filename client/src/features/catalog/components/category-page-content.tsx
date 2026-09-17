"use client";

import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
} from "@/components/catalog/catalog-states";
import { ProductMedia } from "@/components/catalog/product-media";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { ListingThumbnail } from "@/components/marketplace/listing-thumbnail";
import { SectionHeader } from "@/components/marketplace/section-header";
import { CategoryProductGrid } from "@/features/catalog/components/product-list-sections";
import { findSiblingsInCategoryTree } from "@/features/catalog/lib/find-siblings-in-category-tree";
import { useCategory, useCategoryTree } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";
import { productSwatchIndex } from "@/lib/catalog-display";
import type {
  CategoryPublicDetail,
  CategoryPublicSummary,
} from "@/types/catalog";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "This category could not be found.";
    }

    return error.message;
  }

  return "We couldn't load this category. Please try again.";
}

export function CategoryPageContent({ slug }: { slug: string }) {
  const { data, isLoading, isError, error, refetch } = useCategory(slug);

  if (isLoading) {
    return <CategoryPageSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <CatalogErrorState
          message={catalogErrorMessage(error ?? new Error("Not found"))}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (data.children.length > 0 && data.depth === 0) {
    return <DepartmentIndex category={data} />;
  }

  return <LeafCategory category={data} />;
}

function CategoryPageSkeleton() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="h-4 w-48 animate-pulse rounded bg-muted" />
      <div className="mt-6 h-48 animate-pulse rounded-2xl bg-muted" />
      <div className="mt-12 h-64 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}

function LeafCategory({ category }: { category: CategoryPublicDetail }) {
  const parent = category.breadcrumb.at(-2) ?? null;
  const { data: categoryTree } = useCategoryTree();
  const siblings = findSiblingsInCategoryTree(categoryTree, category.slug);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <Breadcrumb
        trail={[
          { label: "Categories", href: "/categories" },
          ...category.breadcrumb.slice(0, -1).map((item) => ({
            label: item.name,
            href: `/c/${item.slug}`,
          })),
        ]}
        current={category.name}
      />

      <header className="mt-6 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[1.6fr_1fr] lg:gap-10">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
              <CategoryIcon
                name={category.iconName ?? category.slug}
                className="size-5"
              />
            </span>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              {category.name}
            </h1>
          </div>

          {category.description && (
            <p className="mt-4 text-sm text-muted-foreground sm:text-base">
              {category.description}
            </p>
          )}

          {category.culturalMeaning && (
            <>
              <h2 className="mt-7 text-xs font-semibold tracking-widest text-primary uppercase">
                What it means
              </h2>
              <p className="mt-2 text-sm leading-relaxed sm:text-base">
                {category.culturalMeaning}
              </p>
            </>
          )}
        </div>

        <aside className="space-y-5 rounded-xl bg-background p-5">
          {category.originRegion && (
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <MapPin className="size-3.5" />
                Origin
              </h3>
              <p className="mt-1.5 text-sm font-medium">
                {category.originRegion}
              </p>
            </div>
          )}

          {category.occasions && category.occasions.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Worn for
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {category.occasions.map((occasion) => (
                  <li
                    key={occasion}
                    className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground capitalize"
                  >
                    {occasion}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {category.imageUrl ? (
            <ProductMedia
              productId={category.id}
              label={category.name}
              imageUrl={category.imageUrl}
              altText={category.name}
              className="aspect-[4/3] w-full rounded-lg"
            />
          ) : (
            <ListingThumbnail
              label={category.name}
              swatch={productSwatchIndex(category.id)}
              className="aspect-[4/3] w-full rounded-lg"
            />
          )}
        </aside>
      </header>

      <section className="mt-12" aria-labelledby="listings-heading">
        <SectionHeader
          id="listings-heading"
          title={`Shop ${category.name.toLowerCase()}`}
          subtitle="From designers holding space on the marketplace"
        />
        <CategoryProductGrid categorySlug={category.slug} limit={8} />
      </section>

      {(siblings.length > 0 || parent) && (
        <RelatedCategories
          parent={parent}
          siblings={siblings}
        />
      )}
    </div>
  );
}

function DepartmentIndex({ category }: { category: CategoryPublicDetail }) {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <Breadcrumb
        trail={[{ label: "Categories", href: "/categories" }]}
        current={category.name}
      />

      <header className="mt-6 max-w-2xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {category.description}
          </p>
        )}
      </header>

      {category.children.length === 0 ? (
        <div className="mt-10">
          <CatalogEmptyState
            title="No subcategories yet"
            message="Products in this department will be organised here soon."
          />
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {category.children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/c/${child.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-brand-300 hover:shadow-brand"
              >
                {child.imageUrl ? (
                  <ProductMedia
                    productId={child.id}
                    label={child.name}
                    imageUrl={child.imageUrl}
                    altText={child.name}
                    className="aspect-[16/7] w-full"
                  />
                ) : (
                  <ListingThumbnail
                    label={child.name}
                    swatch={productSwatchIndex(child.id)}
                    className="aspect-[16/7] w-full"
                  />
                )}
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-base font-semibold group-hover:text-primary">
                    {child.name}
                  </h2>
                  {child.description && (
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      {child.description}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {child.productCount} listing
                    {child.productCount === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RelatedCategories({
  parent,
  siblings,
}: {
  parent: CategoryPublicSummary | null;
  siblings: CategoryPublicSummary[];
}) {
  if (siblings.length === 0) {
    return null;
  }

  return (
    <section className="mt-12" aria-labelledby="related-heading">
      <SectionHeader
        id="related-heading"
        title={`More in ${parent?.name ?? "this department"}`}
      />
      <ul className="flex flex-wrap gap-2">
        {siblings.map((sibling) => (
          <li key={sibling.id}>
            <Link
              href={`/c/${sibling.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-brand-300 hover:text-primary"
            >
              <CategoryIcon
                name={sibling.iconName ?? sibling.slug}
                className="size-4"
              />
              {sibling.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Breadcrumb({
  trail,
  current,
}: {
  trail: { label: string; href: string }[];
  current: string;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        {trail.map((item) => (
          <li key={item.href} className="flex items-center gap-1">
            <Link href={item.href} className="hover:text-primary hover:underline">
              {item.label}
            </Link>
            <ChevronRight className="size-3" aria-hidden />
          </li>
        ))}
        <li className="font-medium text-foreground" aria-current="page">
          {current}
        </li>
      </ol>
    </nav>
  );
}
