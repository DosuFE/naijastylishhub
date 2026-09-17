"use client";

import Link from "next/link";
import { Sparkles, UserRound, Users, type LucideIcon } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
} from "@/components/catalog/catalog-states";
import { CategoryIcon } from "@/components/marketplace/category-icon";
import { useCategoryTree } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";

const departmentIcons: Record<string, LucideIcon> = {
  Sparkles,
  UserRound,
  Users,
  men: UserRound,
  women: Sparkles,
  unisex: Users,
};

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load categories. Please try again.";
}

export function CategoryDepartmentPanel() {
  const { data, isLoading, isError, error, refetch } = useCategoryTree();

  if (isLoading) {
    return (
      <ul className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <li
            key={index}
            className="h-64 animate-pulse rounded-2xl border border-border bg-card"
          />
        ))}
      </ul>
    );
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.length) {
    return (
      <CatalogEmptyState
        title="Categories coming soon"
        message="The marketplace taxonomy is being set up."
      />
    );
  }

  return (
    <ul className="grid gap-4 lg:grid-cols-3">
      {data.map((department) => {
        const Icon =
          departmentIcons[department.iconName ?? ""] ??
          departmentIcons[department.slug] ??
          Sparkles;

        return (
          <li
            key={department.id}
            className="rounded-2xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                <Icon className="size-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold">
                  <Link
                    href={`/c/${department.slug}`}
                    className="hover:text-primary"
                  >
                    {department.name}
                  </Link>
                </h3>
                {department.description && (
                  <p className="text-xs text-muted-foreground">
                    {department.description}
                  </p>
                )}
              </div>
            </div>

            <ul className="mt-5 space-y-1.5">
              {department.children.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/c/${category.slug}`}
                    className="group flex items-baseline justify-between gap-2 rounded-md py-1 text-sm text-muted-foreground hover:text-primary"
                  >
                    <span className="group-hover:underline">{category.name}</span>
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              href={`/c/${department.slug}`}
              className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
            >
              Shop all {department.name.toLowerCase()}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function CategoriesDirectory() {
  const { data, isLoading, isError, error, refetch } = useCategoryTree();

  if (isLoading) {
    return (
      <div className="mt-10 space-y-12">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-48 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
        className="mt-10"
      />
    );
  }

  if (!data?.length) {
    return (
      <CatalogEmptyState
        title="Categories coming soon"
        message="The marketplace taxonomy is being set up."
        className="mt-10"
      />
    );
  }

  return (
    <div className="mt-10 space-y-12">
      {data.map((department) => (
        <section key={department.id} aria-labelledby={`dept-${department.slug}`}>
          <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
            <div>
              <h2
                id={`dept-${department.slug}`}
                className="text-xl font-bold sm:text-2xl"
              >
                {department.name}
              </h2>
              {department.description && (
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {department.description}
                </p>
              )}
            </div>
            <Link
              href={`/c/${department.slug}`}
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
            >
              Shop all
            </Link>
          </div>

          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {department.children.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/c/${category.slug}`}
                  className="flex h-full gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:border-brand-300 hover:shadow-brand"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
                    <CategoryIcon
                      name={category.iconName ?? category.slug}
                      className="size-5"
                    />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{category.name}</h3>
                    {category.description && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {category.description}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
