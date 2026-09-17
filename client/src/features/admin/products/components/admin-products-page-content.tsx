"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { AdminInlineNotice } from "@/features/admin/components/admin-inline-notice";
import { AdminProductStatusBadge } from "@/features/admin/products/components/admin-product-status-badge";
import {
  AdminProductErrorState,
  AdminProductsEmptyState,
  AdminProductsPageSkeleton,
} from "@/features/admin/products/components/admin-product-states";
import {
  formatAdminProductDate,
  sellerDisplayName,
} from "@/features/admin/products/lib/admin-product-display";
import {
  adminProductErrorMessage,
  adminProductPublishIssues,
} from "@/features/admin/products/lib/admin-product-errors";
import {
  useAdminProducts,
  useDeleteAdminProduct,
  usePublishAdminProduct,
  useUnpublishAdminProduct,
} from "@/features/admin/products/hooks/use-admin-products";
import { formatNaira } from "@/lib/utils";
import type { ProductStatus } from "@/types/product";

const STATUS_OPTIONS: { value: ProductStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "active", label: "Published" },
  { value: "out_of_stock", label: "Out of stock" },
  { value: "archived", label: "Archived" },
];

function buildProductsHref(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value) {
      search.set(key, value);
    }
  }

  const query = search.toString();
  return query ? `/admin/products?${query}` : "/admin/products";
}

function AdminProductRowActions({ productId, status }: { productId: string; status: ProductStatus }) {
  const publishMutation = usePublishAdminProduct(productId);
  const unpublishMutation = useUnpublishAdminProduct(productId);
  const deleteMutation = useDeleteAdminProduct();
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [publishIssues, setPublishIssues] = useState<string[]>([]);
  const pending =
    publishMutation.isPending || unpublishMutation.isPending || deleteMutation.isPending;

  async function onPublish() {
    setActionError(null);
    setActionSuccess(null);
    setPublishIssues([]);

    try {
      await publishMutation.mutateAsync();
      setActionSuccess("Product published.");
    } catch (error) {
      const issues = adminProductPublishIssues(error);
      setPublishIssues(issues);
      if (!issues.length) {
        setActionError(adminProductErrorMessage(error));
      }
    }
  }

  async function onUnpublish() {
    setActionError(null);
    setActionSuccess(null);
    setPublishIssues([]);

    try {
      await unpublishMutation.mutateAsync();
      setActionSuccess("Product unpublished.");
    } catch (error) {
      setActionError(adminProductErrorMessage(error));
    }
  }

  async function onDelete() {
    if (!window.confirm("Soft-delete this product?")) {
      return;
    }

    setActionError(null);
    setActionSuccess(null);
    setPublishIssues([]);

    try {
      await deleteMutation.mutateAsync(productId);
      setActionSuccess("Product deleted.");
    } catch (error) {
      setActionError(adminProductErrorMessage(error));
    }
  }

  return (
    <div className="space-y-2">
    <div className="flex flex-wrap gap-2">
      <Link
        href={`/admin/products/${productId}`}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        Edit
      </Link>
      {status === "active" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={(event) => {
            event.stopPropagation();
            void onUnpublish();
          }}
        >
          Unpublish
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={(event) => {
            event.stopPropagation();
            void onPublish();
          }}
        >
          Publish
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={(event) => {
          event.stopPropagation();
          void onDelete();
        }}
      >
        Delete
      </Button>
    </div>
      {actionSuccess ? (
        <AdminInlineNotice variant="success" message={actionSuccess} className="text-xs" />
      ) : null}
      {actionError ? (
        <AdminInlineNotice variant="error" message={actionError} className="text-xs" />
      ) : null}
      {publishIssues.length ? (
        <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
          {publishIssues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function AdminProductsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const status = (searchParams.get("status") ?? "") as ProductStatus | "";
  const search = searchParams.get("search") ?? "";

  const query = {
    page,
    limit: 20,
    sortOrder: "DESC" as const,
    sortBy: "updatedAt",
    ...(status ? { status } : {}),
    ...(search ? { search } : {}),
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminProducts(query);

  function onFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextSearch = String(formData.get("search") ?? "").trim();

    router.push(
      buildProductsHref({
        page: "1",
        status: status || undefined,
        search: nextSearch || undefined,
      }),
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Products</h1>
        <AdminProductsPageSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-bold">Products</h1>
        <AdminProductErrorState
          message={adminProductErrorMessage(error)}
          onRetry={() => {
            void refetch();
          }}
        />
      </div>
    );
  }

  const hasFilters = Boolean(status || search);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Products</h1>
        <Link href="/admin/products/new" className={buttonVariants({ variant: "primary" })}>
          <Plus className="size-4" aria-hidden />
          Create product
        </Link>
      </div>

      <form
        key={`product-filters-${status}-${search}`}
        className="mt-6 grid gap-4 rounded-xl border border-border bg-card p-4 md:grid-cols-[1fr_auto_auto]"
        onSubmit={onFilterSubmit}
      >
        <div className="space-y-1.5">
          <Label htmlFor="admin-product-search">Search</Label>
          <Input
            id="admin-product-search"
            name="search"
            defaultValue={search}
            placeholder="Product name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-product-status">Status</Label>
          <Select
            id="admin-product-status"
            value={status}
            onChange={(event) => {
              router.push(
                buildProductsHref({
                  page: "1",
                  status: event.target.value || undefined,
                  search: search || undefined,
                }),
              );
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="submit">Apply search</Button>
        </div>
      </form>

      {!data?.items.length ? (
        <AdminProductsEmptyState hasFilters={hasFilters} />
      ) : (
        <>
          <div className="mt-8 hidden overflow-x-auto rounded-xl border border-border md:block" aria-busy={isFetching}>
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Seller</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((product) => (
                  <tr key={product.id} className="border-b border-border/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {product.primaryImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.primaryImageUrl}
                            alt={`${product.name} thumbnail`}
                            className="size-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="size-12 rounded-lg bg-muted" aria-hidden />
                        )}
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {product.sku ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <AdminProductStatusBadge status={product.status} />
                    </td>
                    <td className="px-4 py-3">{formatNaira(Number(product.basePrice))}</td>
                    <td className="px-4 py-3">{product.totalStock}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {product.seller
                        ? sellerDisplayName(product.seller)
                        : product.designer?.storeName ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatAdminProductDate(product.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <AdminProductRowActions
                        productId={product.id}
                        status={product.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 space-y-4 md:hidden" aria-busy={isFetching}>
            {data.items.map((product) => (
              <article
                key={product.id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex gap-3">
                  {product.primaryImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.primaryImageUrl}
                      alt={`${product.name} thumbnail`}
                      className="size-16 rounded-lg object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-medium">{product.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {product.sku ?? "No SKU"} ·{" "}
                      {formatAdminProductDate(product.updatedAt)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <AdminProductStatusBadge status={product.status} />
                      <span className="text-sm">{formatNaira(Number(product.basePrice))}</span>
                      <span className="text-sm text-muted-foreground">
                        Stock {product.totalStock}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-4">
                  <AdminProductRowActions productId={product.id} status={product.status} />
                </div>
              </article>
            ))}
          </div>

          {data.meta.totalPages > 1 ? (
            <nav
              className="mt-8 flex items-center justify-center gap-3"
              aria-label="Admin products pagination"
            >
              <Link
                href={buildProductsHref({
                  page: String(Math.max(1, page - 1)),
                  status: status || undefined,
                  search: search || undefined,
                })}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: page <= 1 ? "pointer-events-none opacity-50" : undefined,
                })}
              >
                <ChevronLeft className="size-4" />
                Previous
              </Link>
              <span className="text-sm text-muted-foreground">
                Page {data.meta.page} of {data.meta.totalPages}
              </span>
              <Link
                href={buildProductsHref({
                  page: String(Math.min(data.meta.totalPages, page + 1)),
                  status: status || undefined,
                  search: search || undefined,
                })}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className:
                    page >= data.meta.totalPages
                      ? "pointer-events-none opacity-50"
                      : undefined,
                })}
              >
                Next
                <ChevronRight className="size-4" />
              </Link>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
