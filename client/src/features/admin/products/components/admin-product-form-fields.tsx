"use client";

import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";

import { Label, Select } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { AdminSellerSelect } from "@/features/admin/products/components/admin-seller-select";
import { AdminProductVariantEditor } from "@/features/admin/products/components/admin-product-variant-editor";
import { flattenCategoryTree } from "@/features/admin/products/lib/flatten-category-tree";
import { useBrands, useCategoryTree } from "@/features/catalog/hooks/use-catalog";
import { NIGERIAN_STATES } from "@/config/nigeria";
import type {
  AdminProductCreateFormValues,
  AdminProductEditFormValues,
} from "@/schemas/admin-product.schema";

type SharedFormValues = AdminProductEditFormValues;

export function AdminProductFormFields({
  mode,
  register,
  control,
  errors,
  setValue,
  sellerUserId,
  sellerError,
  reservedByIndex,
  disabled,
}: {
  mode: "create" | "edit";
  register: UseFormRegister<SharedFormValues> | UseFormRegister<AdminProductCreateFormValues>;
  control: Control<SharedFormValues> | Control<AdminProductCreateFormValues>;
  errors: FieldErrors<SharedFormValues> | FieldErrors<AdminProductCreateFormValues>;
  setValue?: (name: "sellerUserId", value: string) => void;
  sellerUserId?: string;
  sellerError?: string;
  reservedByIndex?: Record<number, number>;
  disabled?: boolean;
}) {
  const sharedRegister = register as UseFormRegister<SharedFormValues>;
  const sharedControl = control as Control<SharedFormValues>;
  const sharedErrors = errors as FieldErrors<SharedFormValues>;
  const { data: categoryTree } = useCategoryTree();
  const { data: brandsData } = useBrands({ page: 1, limit: 100 });

  const categories = categoryTree ? flattenCategoryTree(categoryTree) : [];
  const brands = brandsData?.items ?? [];

  return (
    <div className="space-y-8">
      {mode === "edit" ? (
        <p className="text-sm text-muted-foreground">
          Changes here update the live catalog listing only. Existing customer
          orders keep their original item snapshots (price, title, and images at
          checkout).
        </p>
      ) : null}

      {mode === "create" ? (
        <AdminSellerSelect
          value={sellerUserId ?? ""}
          onChange={(value) => setValue?.("sellerUserId", value)}
          error={sellerError}
          disabled={disabled}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="name">Product name</Label>
          <Input
            id="name"
            {...sharedRegister("name")}
            hasError={Boolean(sharedErrors.name)}
            disabled={disabled}
          />
          {sharedErrors.name?.message ? (
            <p className="text-xs text-destructive">{String(sharedErrors.name.message)}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="basePrice">Base price (NGN)</Label>
          <Input
            id="basePrice"
            type="number"
            min={1}
            step="0.01"
            {...sharedRegister("basePrice")}
            hasError={Boolean(sharedErrors.basePrice)}
            disabled={disabled}
          />
          {sharedErrors.basePrice?.message ? (
            <p className="text-xs text-destructive">
              {String(sharedErrors.basePrice.message)}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="discountPrice">Discount price</Label>
          <Input
            id="discountPrice"
            type="number"
            min={0}
            step="0.01"
            {...sharedRegister("discountPrice")}
            hasError={Boolean(sharedErrors.discountPrice)}
            disabled={disabled}
          />
          {sharedErrors.discountPrice?.message ? (
            <p className="text-xs text-destructive">
              {String(sharedErrors.discountPrice.message)}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Category</Label>
          <Select
            id="categoryId"
            {...sharedRegister("categoryId")}
            hasError={Boolean(sharedErrors.categoryId)}
            disabled={disabled}
          >
            <option value="">Select category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {"—".repeat(category.depth)} {category.label}
              </option>
            ))}
          </Select>
          {sharedErrors.categoryId?.message ? (
            <p className="text-xs text-destructive">
              {String(sharedErrors.categoryId.message)}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="brandId">Brand</Label>
          <Select
            id="brandId"
            {...sharedRegister("brandId")}
            disabled={disabled}
          >
            <option value="">No brand</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="gender">Gender</Label>
          <Select id="gender" {...sharedRegister("gender")} disabled={disabled}>
            <option value="">Default</option>
            <option value="men">Men</option>
            <option value="women">Women</option>
            <option value="unisex">Unisex</option>
            <option value="boys">Boys</option>
            <option value="girls">Girls</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="fulfilmentType">Fulfilment</Label>
          <Select
            id="fulfilmentType"
            {...sharedRegister("fulfilmentType")}
            disabled={disabled}
          >
            <option value="">Default (ready to wear)</option>
            <option value="ready_to_wear">Ready to wear</option>
            <option value="made_to_order">Made to order</option>
            <option value="custom_design">Custom design</option>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="shortDescription">Short description</Label>
        <Input
          id="shortDescription"
          {...sharedRegister("shortDescription")}
          disabled={disabled}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          className="min-h-32 w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm"
          {...sharedRegister("description")}
          disabled={disabled}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="material">Material</Label>
          <Input id="material" {...sharedRegister("material")} disabled={disabled} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="locationState">Location state</Label>
          <Select id="locationState" {...sharedRegister("locationState")} disabled={disabled}>
            <option value="">Select state</option>
            {NIGERIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="productionDays">Production days</Label>
          <Input
            id="productionDays"
            type="number"
            min={0}
            {...sharedRegister("productionDays")}
            disabled={disabled}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="deliveryFee">Delivery fee</Label>
          <Input
            id="deliveryFee"
            type="number"
            min={0}
            step="0.01"
            {...sharedRegister("deliveryFee")}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="tagsInput">Tags (comma-separated)</Label>
        <Input id="tagsInput" {...sharedRegister("tagsInput")} disabled={disabled} />
      </div>

      <AdminProductVariantEditor
        control={sharedControl}
        register={sharedRegister}
        errors={sharedErrors}
        reservedByIndex={reservedByIndex}
      />
    </div>
  );
}
