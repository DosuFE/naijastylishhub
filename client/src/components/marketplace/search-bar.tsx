"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo } from "react";
import { Search } from "lucide-react";

import { Select } from "@/components/ui/form-controls";
import { useCategoryTree } from "@/features/catalog/hooks/use-catalog";
import { buildCatalogSearchUrl } from "@/schemas/catalog-search.schema";
import { cn } from "@/lib/utils";

export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const { data: categoryTree } = useCategoryTree();

  const categoryOptions = useMemo(() => {
    if (!categoryTree) {
      return [];
    }

    return categoryTree.flatMap((department) =>
      department.children.map((category) => ({
        value: category.slug,
        label: `${department.name} · ${category.name}`,
      })),
    );
  }, [categoryTree]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const q = String(formData.get("q") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();

    router.push(
      buildCatalogSearchUrl({
        q: q || undefined,
        category: category || undefined,
        page: 1,
      }),
    );
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        "flex h-11 w-full items-center rounded-lg border-2 border-primary bg-card",
        "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1 focus-within:ring-offset-background",
        className,
      )}
    >
      <span className="grid place-items-center pl-3 text-muted-foreground">
        <Search className="size-4" />
      </span>

      <label htmlFor="marketplace-search" className="sr-only">
        Search for anything
      </label>
      <input
        id="marketplace-search"
        name="q"
        type="search"
        placeholder="Search Agbada, lace, Aso-Ebi, bridal, fabrics…"
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
      />

      <div className="hidden h-6 w-px bg-border sm:block" />

      <label htmlFor="search-category" className="sr-only">
        Category
      </label>
      <Select
        id="search-category"
        name="category"
        defaultValue=""
        className="hidden h-full max-w-[10rem] rounded-none border-0 bg-transparent px-3 text-xs sm:block"
      >
        <option value="">All categories</option>
        {categoryOptions.map((category) => (
          <option key={category.value} value={category.value}>
            {category.label}
          </option>
        ))}
      </Select>

      <button
        type="submit"
        className="h-full shrink-0 rounded-r-md bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        Search
      </button>
    </form>
  );
}
