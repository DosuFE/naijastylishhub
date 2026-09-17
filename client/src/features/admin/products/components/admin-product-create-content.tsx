"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminProductFormFields } from "@/features/admin/products/components/admin-product-form-fields";
import { adminProductErrorMessage } from "@/features/admin/products/lib/admin-product-errors";
import { buildCreatePayload } from "@/features/admin/products/lib/map-admin-product-form";
import { DEFAULT_VARIANT_ROW } from "@/features/admin/products/lib/map-admin-product-form";
import { useCreateAdminProduct } from "@/features/admin/products/hooks/use-admin-products";
import {
  adminProductCreateSchema,
  type AdminProductCreateFormValues,
} from "@/schemas/admin-product.schema";

export function AdminProductCreateContent() {
  const router = useRouter();
  const createMutation = useCreateAdminProduct();
  const [images, setImages] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<AdminProductCreateFormValues>({
    resolver: zodResolver(
      adminProductCreateSchema,
    ) as Resolver<AdminProductCreateFormValues>,
    defaultValues: {
      sellerUserId: "",
      name: "",
      shortDescription: "",
      description: "",
      basePrice: 0,
      categoryId: "",
      brandId: "",
      tagsInput: "",
      variants: [{ ...DEFAULT_VARIANT_ROW }],
    },
  });

  const pending = createMutation.isPending;

  async function onSubmit(values: AdminProductCreateFormValues) {
    setFormError(null);

    try {
      const product = await createMutation.mutateAsync({
        payload: buildCreatePayload(values),
        images,
      });
      router.push(`/admin/products/${product.id}`);
    } catch (error) {
      setFormError(adminProductErrorMessage(error));
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Create product</h1>
        <Link href="/admin/products" className={buttonVariants({ variant: "outline" })}>
          Back to products
        </Link>
      </div>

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
              mode="create"
              register={form.register}
              control={form.control}
              errors={form.formState.errors}
              setValue={(name, value) => form.setValue(name, value)}
              sellerUserId={form.watch("sellerUserId")}
              sellerError={form.formState.errors.sellerUserId?.message}
              disabled={pending}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Photographs (optional)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={pending}
              onChange={(event) => {
                setImages(event.target.files ? Array.from(event.target.files) : []);
              }}
            />
            <p className="text-xs text-muted-foreground">
              You can also upload images after the product is created.
            </p>
          </CardContent>
        </Card>

        {formError ? (
          <p className="text-sm text-destructive" role="alert">
            {formError}
          </p>
        ) : null}

        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create product"}
        </Button>
      </form>
    </div>
  );
}
