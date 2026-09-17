"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, Select } from "@/components/ui/form-controls";
import { useAddToCart } from "@/features/cart/hooks/use-cart";
import { MAX_CART_NOTE_LENGTH } from "@/schemas/cart.schema";
import { validateAddToCartInput } from "@/schemas/cart.schema";
import { ApiError } from "@/lib/api-client";
import type { ProductDetail, ProductDetailVariant } from "@/types/catalog";

function requiresVariantSelection(
  product: ProductDetail,
  activeVariants: ProductDetailVariant[],
): boolean {
  return (
    product.fulfilmentType === "ready_to_wear" && activeVariants.length > 0
  );
}

function mutationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't add this item to your bag. Please try again.";
}

export function AddToCartPanel({ product }: { product: ProductDetail }) {
  const addToCart = useAddToCart();
  const activeVariants = product.variants.filter((variant) => variant.isActive);

  const [variantId, setVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [chest, setChest] = useState("");
  const [waist, setWaist] = useState("");
  const [hips, setHips] = useState("");
  const [fabricChoice, setFabricChoice] = useState("");
  const [styleNotes, setStyleNotes] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [addedMessage, setAddedMessage] = useState(false);

  const needsVariant = requiresVariantSelection(product, activeVariants);
  const showCustomization =
    product.isCustomizable ||
    product.requiresMeasurements ||
    product.fulfilmentType !== "ready_to_wear";

  function handleSubmit() {
    setValidationError(null);
    setAddedMessage(false);

    const customization =
      showCustomization &&
      (product.requiresMeasurements ||
        fabricChoice ||
        styleNotes ||
        chest ||
        waist ||
        hips)
        ? {
            ...(product.requiresMeasurements && {
              measurements: {
                ...(chest ? { chest: Number(chest) } : {}),
                ...(waist ? { waist: Number(waist) } : {}),
                ...(hips ? { hips: Number(hips) } : {}),
              },
            }),
            ...(fabricChoice ? { fabricChoice } : {}),
            ...(styleNotes ? { styleNotes } : {}),
          }
        : undefined;

    const validation = validateAddToCartInput(
      {
        variantId: variantId || undefined,
        quantity,
        note: note || undefined,
        customization,
      },
      {
        requiresVariant: needsVariant,
        requiresMeasurements: product.requiresMeasurements,
      },
    );

    if (!validation.ok) {
      setValidationError(validation.message);
      return;
    }

    addToCart.mutate(
      {
        productId: product.id,
        variantId: validation.data.variantId,
        quantity: validation.data.quantity,
        note: validation.data.note,
        customization: validation.data.customization,
      },
      {
        onSuccess: () => {
          setValidationError(null);
          setAddedMessage(true);
        },
      },
    );
  }

  return (
    <div className="mt-8 space-y-4">
      {activeVariants.length > 0 && (
        <div>
          <Label htmlFor={`variant-${product.id}`}>Size & colour</Label>
          <Select
            id={`variant-${product.id}`}
            className="mt-2"
            value={variantId}
            hasError={Boolean(validationError && needsVariant && !variantId)}
            onChange={(event) => setVariantId(event.target.value)}
          >
            <option value="">Select a variant</option>
            {activeVariants.map((variant) => (
              <option
                key={variant.id}
                value={variant.id}
                disabled={variant.availableStock <= 0}
              >
                {variant.size} · {variant.color}
                {variant.availableStock <= 0
                  ? " — out of stock"
                  : product.fulfilmentType === "ready_to_wear"
                    ? ` — ${variant.availableStock} left`
                    : ""}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div>
        <Label htmlFor={`quantity-${product.id}`}>Quantity</Label>
        <Input
          id={`quantity-${product.id}`}
          type="number"
          min={1}
          max={99}
          className="mt-2 max-w-[8rem]"
          value={quantity}
          onChange={(event) => {
            const next = Number(event.target.value);

            if (!Number.isFinite(next)) {
              return;
            }

            setQuantity(Math.min(99, Math.max(1, Math.trunc(next))));
          }}
        />
      </div>

      {showCustomization && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Personalisation</p>

          {product.requiresMeasurements && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor={`chest-${product.id}`}>Chest (in)</Label>
                <Input
                  id={`chest-${product.id}`}
                  type="number"
                  min={0}
                  step={0.5}
                  className="mt-2"
                  value={chest}
                  onChange={(event) => setChest(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor={`waist-${product.id}`}>Waist (in)</Label>
                <Input
                  id={`waist-${product.id}`}
                  type="number"
                  min={0}
                  step={0.5}
                  className="mt-2"
                  value={waist}
                  onChange={(event) => setWaist(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor={`hips-${product.id}`}>Hips (in)</Label>
                <Input
                  id={`hips-${product.id}`}
                  type="number"
                  min={0}
                  step={0.5}
                  className="mt-2"
                  value={hips}
                  onChange={(event) => setHips(event.target.value)}
                />
              </div>
            </div>
          )}

          {product.isCustomizable && (
            <>
              <div>
                <Label htmlFor={`fabric-${product.id}`}>Fabric choice</Label>
                <Input
                  id={`fabric-${product.id}`}
                  className="mt-2"
                  value={fabricChoice}
                  onChange={(event) => setFabricChoice(event.target.value)}
                  placeholder="e.g. Italian silk, Ankara wax print"
                />
              </div>
              <div>
                <Label htmlFor={`style-notes-${product.id}`}>Style notes</Label>
                <Input
                  id={`style-notes-${product.id}`}
                  className="mt-2"
                  value={styleNotes}
                  onChange={(event) => setStyleNotes(event.target.value)}
                  placeholder="Collar style, lining preference, etc."
                />
              </div>
            </>
          )}
        </div>
      )}

      <div>
        <Label htmlFor={`note-${product.id}`}>Order note (optional)</Label>
        <Input
          id={`note-${product.id}`}
          className="mt-2"
          value={note}
          maxLength={MAX_CART_NOTE_LENGTH}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Special instructions for the designer"
        />
      </div>

      {(validationError || addToCart.isError) && (
        <p className="text-sm text-destructive" role="alert">
          {validationError ?? mutationErrorMessage(addToCart.error)}
        </p>
      )}

      {addedMessage && (
        <p className="text-sm font-medium text-success" role="status">
          Added to your bag.
        </p>
      )}

      <Button
        type="button"
        size="lg"
        fullWidth
        className="sm:w-auto"
        disabled={addToCart.isPending}
        onClick={handleSubmit}
      >
        {addToCart.isPending ? "Adding…" : "Add to bag"}
      </Button>
    </div>
  );
}
