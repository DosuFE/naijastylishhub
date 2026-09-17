"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox, Label, Select } from "@/components/ui/form-controls";
import { useCategoryTree, useBrands, useDesigners } from "@/features/catalog/hooks/use-catalog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import {
  DEFAULT_CATALOG_SEARCH,
  FASHION_STYLES,
  PRODUCT_GENDERS,
  PRODUCT_SORT_FIELDS,
  SORT_ORDERS,
  buildCatalogSearchUrl,
  fashionStyleLabels,
  productSortLabels,
  type CatalogSearchParams,
} from "@/schemas/catalog-search.schema";

type CatalogFiltersProps = {
  params: CatalogSearchParams;
  className?: string;
};

export function CatalogFilters({ params, className }: CatalogFiltersProps) {
  const router = useRouter();
  const { data: categoryTree } = useCategoryTree();
  const { data: brands } = useBrands({ limit: 100, sortBy: "name", sortOrder: "ASC" });
  const { data: designers } = useDesigners({
    limit: 100,
    sortBy: "storeName",
    sortOrder: "ASC",
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [keyword, setKeyword] = useState(params.q ?? "");
  const debouncedKeyword = useDebouncedValue(keyword, 450);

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

  const navigate = useCallback(
    (next: Partial<CatalogSearchParams>) => {
      router.push(
        buildCatalogSearchUrl({
          ...params,
          ...next,
          page: next.page ?? 1,
        }),
      );
    },
    [params, router],
  );

  useEffect(() => {
    const normalizedDebounced = debouncedKeyword.trim() || undefined;
    const normalizedCurrent = params.q?.trim() || undefined;

    if (normalizedDebounced === normalizedCurrent) {
      return;
    }

    navigate({ q: normalizedDebounced, page: 1 });
  }, [debouncedKeyword, navigate, params.q]);

  const clearFilters = () => {
    router.push("/search");
    setKeyword("");
    setMobileOpen(false);
  };

  const filterPanel = (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="catalog-search-q">Search</Label>
        <Input
          id="catalog-search-q"
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Agbada, lace, bridal…"
        />
      </div>

      <FilterField label="Category" htmlFor="catalog-filter-category">
        <Select
          id="catalog-filter-category"
          value={params.category ?? ""}
          onChange={(event) =>
            navigate({
              category: event.target.value || undefined,
              page: 1,
            })
          }
        >
          <option value="">All categories</option>
          {categoryOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FilterField>

      <FilterField label="Brand" htmlFor="catalog-filter-brand">
        <Select
          id="catalog-filter-brand"
          value={params.brand ?? ""}
          onChange={(event) =>
            navigate({ brand: event.target.value || undefined, page: 1 })
          }
        >
          <option value="">Any brand</option>
          {brands?.items.map((brand) => (
            <option key={brand.id} value={brand.slug}>
              {brand.name}
            </option>
          ))}
        </Select>
      </FilterField>

      <FilterField label="Designer storefront" htmlFor="catalog-filter-designer">
        <Select
          id="catalog-filter-designer"
          value={params.designer ?? ""}
          onChange={(event) =>
            navigate({ designer: event.target.value || undefined, page: 1 })
          }
        >
          <option value="">Any designer</option>
          {designers?.items.map((designer) => (
            <option key={designer.id} value={designer.slug}>
              {designer.storeName}
            </option>
          ))}
        </Select>
      </FilterField>

      <FilterField label="Gender" htmlFor="catalog-filter-gender">
        <Select
          id="catalog-filter-gender"
          value={params.gender ?? ""}
          onChange={(event) =>
            navigate({
              gender: (event.target.value || undefined) as CatalogSearchParams["gender"],
              page: 1,
            })
          }
        >
          <option value="">Any gender</option>
          {PRODUCT_GENDERS.map((gender) => (
            <option key={gender} value={gender}>
              {gender.charAt(0).toUpperCase() + gender.slice(1)}
            </option>
          ))}
        </Select>
      </FilterField>

      <FilterField label="Style" htmlFor="catalog-filter-style">
        <Select
          id="catalog-filter-style"
          value={params.style ?? ""}
          onChange={(event) =>
            navigate({
              style: (event.target.value || undefined) as CatalogSearchParams["style"],
              page: 1,
            })
          }
        >
          <option value="">Any style</option>
          {FASHION_STYLES.map((style) => (
            <option key={style} value={style}>
              {fashionStyleLabels[style]}
            </option>
          ))}
        </Select>
      </FilterField>

      <div className="grid grid-cols-2 gap-3">
        <FilterField label="Size" htmlFor="catalog-filter-size">
          <Input
            id="catalog-filter-size"
            value={params.size ?? ""}
            onChange={(event) =>
              navigate({ size: event.target.value || undefined, page: 1 })
            }
            placeholder="e.g. L"
          />
        </FilterField>

        <FilterField label="Color" htmlFor="catalog-filter-color">
          <Input
            id="catalog-filter-color"
            value={params.color ?? ""}
            onChange={(event) =>
              navigate({ color: event.target.value || undefined, page: 1 })
            }
            placeholder="e.g. Gold"
          />
        </FilterField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FilterField label="Min price (₦)" htmlFor="catalog-filter-min-price">
          <Input
            id="catalog-filter-min-price"
            type="number"
            min={0}
            value={params.minPrice ?? ""}
            onChange={(event) =>
              navigate({
                minPrice: event.target.value
                  ? Number(event.target.value)
                  : undefined,
                page: 1,
              })
            }
          />
        </FilterField>

        <FilterField label="Max price (₦)" htmlFor="catalog-filter-max-price">
          <Input
            id="catalog-filter-max-price"
            type="number"
            min={0}
            value={params.maxPrice ?? ""}
            onChange={(event) =>
              navigate({
                maxPrice: event.target.value
                  ? Number(event.target.value)
                  : undefined,
                page: 1,
              })
            }
          />
        </FilterField>
      </div>

      <FilterField label="Minimum rating" htmlFor="catalog-filter-rating">
        <Select
          id="catalog-filter-rating"
          value={params.minRating?.toString() ?? ""}
          onChange={(event) =>
            navigate({
              minRating: event.target.value
                ? Number(event.target.value)
                : undefined,
              page: 1,
            })
          }
        >
          <option value="">Any rating</option>
          {[4, 3, 2, 1].map((rating) => (
            <option key={rating} value={rating}>
              {rating}+ stars
            </option>
          ))}
        </Select>
      </FilterField>

      <div className="flex items-center gap-2">
        <Checkbox
          id="catalog-filter-in-stock"
          checked={Boolean(params.inStockOnly)}
          onChange={(event) =>
            navigate({ inStockOnly: event.target.checked || undefined, page: 1 })
          }
        />
        <Label htmlFor="catalog-filter-in-stock" className="font-normal">
          In stock only
        </Label>
      </div>

      <FilterField label="Sort by" htmlFor="catalog-filter-sort">
        <Select
          id="catalog-filter-sort"
          value={params.sortBy ?? "createdAt"}
          onChange={(event) =>
            navigate({
              sortBy: event.target.value as CatalogSearchParams["sortBy"],
              page: 1,
            })
          }
        >
          {PRODUCT_SORT_FIELDS.map((field) => (
            <option key={field} value={field}>
              {productSortLabels[field]}
            </option>
          ))}
        </Select>
      </FilterField>

      <FilterField label="Sort order" htmlFor="catalog-filter-sort-order">
        <Select
          id="catalog-filter-sort-order"
          value={params.sortOrder ?? "DESC"}
          onChange={(event) =>
            navigate({
              sortOrder: event.target.value as CatalogSearchParams["sortOrder"],
              page: 1,
            })
          }
        >
          {SORT_ORDERS.map((order) => (
            <option key={order} value={order}>
              {order === "DESC" ? "Descending" : "Ascending"}
            </option>
          ))}
        </Select>
      </FilterField>

      <Button type="button" variant="outline" fullWidth onClick={clearFilters}>
        <X className="size-4" />
        Clear filters
      </Button>
    </div>
  );

  return (
    <aside className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between lg:hidden">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="catalog-filters-panel"
        >
          <SlidersHorizontal className="size-4" />
          Filters
        </Button>
      </div>

      <div
        id="catalog-filters-panel"
        className={cn(
          "rounded-2xl border border-border bg-card p-5",
          mobileOpen ? "block" : "hidden lg:block",
        )}
      >
        <h2 className="text-base font-semibold">Filter results</h2>
        <div className="mt-4">{filterPanel}</div>
      </div>
    </aside>
  );
}

function FilterField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function catalogFiltersAreDefault(params: CatalogSearchParams): boolean {
  return (
    !params.q &&
    !params.category &&
    !params.brand &&
    !params.designer &&
    !params.gender &&
    !params.style &&
    !params.size &&
    !params.color &&
    params.minPrice === undefined &&
    params.maxPrice === undefined &&
    params.minRating === undefined &&
    !params.inStockOnly &&
    (params.sortBy ?? "createdAt") === "createdAt" &&
    (params.sortOrder ?? "DESC") === "DESC" &&
    params.page === DEFAULT_CATALOG_SEARCH.page &&
    params.limit === DEFAULT_CATALOG_SEARCH.limit
  );
}
