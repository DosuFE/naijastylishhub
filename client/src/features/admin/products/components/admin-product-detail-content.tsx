"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { AdminInlineNotice } from "@/features/admin/components/admin-inline-notice";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminProductPublishIssuesCard } from "@/features/admin/products/components/admin-product-publish-issues-card";
import { AdminProductFormFields } from "@/features/admin/products/components/admin-product-form-fields";
import { AdminProductImagesPanel } from "@/features/admin/products/components/admin-product-images-panel";
import {
  AdminProductErrorState,
  AdminProductsPageSkeleton,
} from "@/features/admin/products/components/admin-product-states";
import { AdminProductStatusBadge } from "@/features/admin/products/components/admin-product-status-badge";
import {
  buildReservedStockMap,
} from "@/features/admin/products/components/admin-product-variant-editor";
import {
  adminProductErrorMessage,
  adminProductPublishIssues,
} from "@/features/admin/products/lib/admin-product-errors";
import { syncAdminProductEditForm } from "@/features/admin/products/lib/sync-admin-product-form";
import { buildUpdatePayload } from "@/features/admin/products/lib/map-admin-product-form";
import {
  useAdminProduct,
  useDeleteAdminProduct,
  usePublishAdminProduct,
  useUnpublishAdminProduct,
  useUpdateAdminProduct,
} from "@/features/admin/products/hooks/use-admin-products";
import {
  adminProductEditSchema,
  type AdminProductEditFormValues,
} from "@/schemas/admin-product.schema";

export function AdminProductDetailContent({ productId }: { productId: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useAdminProduct(productId);
  const updateMutation = useUpdateAdminProduct(productId);
  const publishMutation = usePublishAdminProduct(productId);
  const unpublishMutation = useUnpublishAdminProduct(productId);
  const deleteMutation = useDeleteAdminProduct();

  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [publishIssues, setPublishIssues] = useState<string[]>([]);
  const loadedProductIdRef = useRef<string | null>(null);

  const form = useForm<AdminProductEditFormValues>({
    resolver: zodResolver(
      adminProductEditSchema,
    ) as Resolver<AdminProductEditFormValues>,
  });

  useEffect(() => {
    if (!data || data.id !== productId) {
      return;
    }

    const isNewProduct = loadedProductIdRef.current !== productId;
    loadedProductIdRef.current = productId;

    syncAdminProductEditForm(form, data, { force: isNewProduct });
  }, [data, productId, form]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-3xl font-bold">Edit product</h1>
        <AdminProductsPageSkeleton />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-3xl font-bold">Edit product</h1>
        <AdminProductErrorState
          message={adminProductErrorMessage(error)}
          onRetry={() => {
            void refetch();
          }}
        />
      </div>
    );
  }

  const pending =
    updateMutation.isPending ||
    publishMutation.isPending ||
    unpublishMutation.isPending ||
    deleteMutation.isPending;

  async function onSubmit(values: AdminProductEditFormValues) {
    setFormError(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMutation.mutateAsync(buildUpdatePayload(values));
      syncAdminProductEditForm(form, updated, { force: true });
      setSuccessMessage("Product saved.");
    } catch (submitError) {
      setFormError(adminProductErrorMessage(submitError));
    }
  }

  async function onPublish() {
    setPublishIssues([]);
    setFormError(null);
    setSuccessMessage(null);

    try {
      const updated = await publishMutation.mutateAsync();
      syncAdminProductEditForm(form, updated, { force: true });
      setSuccessMessage("Product published.");
    } catch (publishError) {
      const issues = adminProductPublishIssues(publishError);
      setPublishIssues(issues);
      if (!issues.length) {
        setFormError(adminProductErrorMessage(publishError));
      }
    }
  }

  async function onUnpublish() {
    setFormError(null);
    setSuccessMessage(null);
    setPublishIssues([]);

    try {
      const updated = await unpublishMutation.mutateAsync();
      syncAdminProductEditForm(form, updated, { force: true });
      setSuccessMessage("Product unpublished.");
    } catch (unpublishError) {
      setFormError(adminProductErrorMessage(unpublishError));
    }
  }

  async function onDelete() {
    if (
      !window.confirm(
        "Soft-delete this draft product? This cannot be undone from the admin UI.",
      )
    ) {
      return;
    }

    setFormError(null);

    try {
      await deleteMutation.mutateAsync(productId);
      router.push("/admin/products");
    } catch (deleteError) {
      setFormError(adminProductErrorMessage(deleteError));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">{data.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            SKU {data.sku ?? "—"} · {data.seller?.email ?? "Seller"}
          </p>
          <div className="mt-2">
            <AdminProductStatusBadge status={data.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products" className={buttonVariants({ variant: "outline" })}>
            Back
          </Link>
          {data.status === "active" ? (
            <Button type="button" variant="outline" disabled={pending} onClick={() => void onUnpublish()}>
              Unpublish
            </Button>
          ) : (
            <Button type="button" disabled={pending} onClick={() => void onPublish()}>
              Publish
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => void onDelete()}
          >
            Delete
          </Button>
        </div>
      </div>

      {successMessage ? (
        <AdminInlineNotice variant="success" message={successMessage} />
      ) : null}

      <AdminProductPublishIssuesCard issues={publishIssues} />

      <AdminProductImagesPanel productId={productId} images={data.images} />

      <form
        className="space-y-6"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit(onSubmit)(event);
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Listing details</CardTitle>
          </CardHeader>
          <CardContent>
            <AdminProductFormFields
              mode="edit"
              register={form.register}
              control={form.control}
              errors={form.formState.errors}
              reservedByIndex={buildReservedStockMap(data.variants)}
              disabled={pending}
            />
          </CardContent>
        </Card>

        {formError ? (
          <p className="text-sm text-destructive" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" disabled={pending}>
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
