"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  useFieldArray,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { DEFAULT_VARIANT_ROW } from "@/features/admin/products/lib/map-admin-product-form";
import type { AdminProductEditFormValues } from "@/schemas/admin-product.schema";
import type { AdminProductVariant } from "@/types/admin-product";

export function AdminProductVariantEditor({
  control,
  register,
  errors,
  reservedByIndex,
}: {
  control: Control<AdminProductEditFormValues>;
  register: UseFormRegister<AdminProductEditFormValues>;
  errors: FieldErrors<AdminProductEditFormValues>;
  reservedByIndex?: Record<number, number>;
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Variants</h3>
          <p className="text-sm text-muted-foreground">
            Submit the full variant grid when saving. Reserved stock is read-only.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ ...DEFAULT_VARIANT_ROW })}
        >
          <Plus className="size-4" aria-hidden />
          Add variant
        </Button>
      </div>

      <div className="space-y-4">
        {fields.map((field, index) => {
          const variantErrors = errors.variants?.[index];
          const reserved = reservedByIndex?.[index];

          return (
            <div
              key={field.id}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium">Variant {index + 1}</p>
                {fields.length > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    aria-label={`Remove variant ${index + 1}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`variant-size-${index}`}>Size</Label>
                  <Input
                    id={`variant-size-${index}`}
                    {...register(`variants.${index}.size`)}
                    hasError={Boolean(variantErrors?.size)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`variant-color-${index}`}>Color</Label>
                  <Input
                    id={`variant-color-${index}`}
                    {...register(`variants.${index}.color`)}
                    hasError={Boolean(variantErrors?.color)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`variant-hex-${index}`}>Color hex</Label>
                  <Input
                    id={`variant-hex-${index}`}
                    placeholder="#1D4ED8"
                    {...register(`variants.${index}.colorHex`)}
                    hasError={Boolean(variantErrors?.colorHex)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`variant-price-${index}`}>Price override</Label>
                  <Input
                    id={`variant-price-${index}`}
                    type="number"
                    min={0}
                    step="0.01"
                    {...register(`variants.${index}.price`)}
                    hasError={Boolean(variantErrors?.price)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`variant-stock-${index}`}>Stock</Label>
                  <Input
                    id={`variant-stock-${index}`}
                    type="number"
                    min={0}
                    {...register(`variants.${index}.stock`)}
                    hasError={Boolean(variantErrors?.stock)}
                  />
                  {variantErrors?.stock?.message ? (
                    <p className="text-xs text-destructive">
                      {String(variantErrors.stock.message)}
                    </p>
                  ) : null}
                </div>
                {reserved != null ? (
                  <div className="space-y-1.5">
                    <Label>Reserved stock</Label>
                    <p className="flex h-11 items-center rounded-lg border border-dashed border-border px-3.5 text-sm text-muted-foreground">
                      {reserved} (read-only)
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function buildReservedStockMap(
  variants: AdminProductVariant[],
): Record<number, number> {
  return Object.fromEntries(
    variants.map((variant, index) => [index, variant.reservedStock]),
  );
}

/** Ensures variant editor tests can assert reservedStock is not registered. */
export const RESERVED_STOCK_FIELD_NAME = "reservedStock";
