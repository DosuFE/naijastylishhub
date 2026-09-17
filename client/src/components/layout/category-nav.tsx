"use client";

import Link from "next/link";

import {
  buildCategoryNavItems,
  buildFallbackCategoryNavItems,
} from "@/components/layout/category-nav-items";
import { useCategoryTree } from "@/features/catalog/hooks/use-catalog";

export function CategoryNav() {
  const { data, isLoading, isError } = useCategoryTree();
  const items =
    isLoading || isError || !data?.length
      ? buildFallbackCategoryNavItems()
      : buildCategoryNavItems(data);

  return (
    <nav
      aria-label="Categories"
      aria-busy={isLoading}
      className="border-b border-border bg-card"
    >
      {isError ? (
        <p className="sr-only">Category navigation is temporarily unavailable.</p>
      ) : null}
      {/* Horizontal scroll rather than wrapping keeps the strip one line deep
          on narrow screens, the way a marketplace nav is expected to behave. */}
      <ul className="mx-auto flex max-w-[1400px] items-center gap-1 overflow-x-auto px-4 py-2 text-sm [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
        {isLoading
          ? buildFallbackCategoryNavItems().map((item, index) => (
              <li key={item.href} className="shrink-0">
                <span
                  aria-hidden="true"
                  className={
                    index === 0
                      ? "inline-block rounded-md px-3 py-1.5 font-semibold text-primary/60 animate-pulse"
                      : "inline-block rounded-md px-3 py-1.5 text-muted-foreground/60 animate-pulse"
                  }
                >
                  {item.label}
                </span>
              </li>
            ))
          : items.map((item, index) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className={
                    index === 0
                      ? "rounded-md px-3 py-1.5 font-semibold text-primary hover:bg-secondary"
                      : "rounded-md px-3 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
      </ul>
    </nav>
  );
}
