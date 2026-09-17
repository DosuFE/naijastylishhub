"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { useCreateAddress } from "@/features/checkout/hooks/use-create-address";
import { addressErrorMessage } from "@/features/checkout/lib/address-errors";
import { NIGERIAN_STATES } from "@/config/nigeria";
import {
  createAddressSchema,
  toCreateAddressPayload,
  type CreateAddressFormInput,
} from "@/schemas/address.schema";
import type { Address } from "@/types/address";
import { cn } from "@/lib/utils";

export function CheckoutAddressForm({
  onAddressCreated,
  onCancel,
  isFirstAddress = false,
  disabled = false,
}: {
  onAddressCreated: (address: Address) => void;
  onCancel?: () => void;
  isFirstAddress?: boolean;
  disabled?: boolean;
}) {
  const createAddress = useCreateAddress();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateAddressFormInput>({
    resolver: zodResolver(createAddressSchema),
    defaultValues: {
      label: "",
      recipientName: "",
      phone: "",
      alternatePhone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      landmark: "",
      deliveryInstructions: "",
    },
  });

  async function onSubmit(values: CreateAddressFormInput) {
    try {
      const address = await createAddress.mutateAsync(
        toCreateAddressPayload(values, { isDefault: isFirstAddress }),
      );

      onAddressCreated(address);
    } catch {
      // Error state comes from mutation state.
    }
  }

  const isSaving = createAddress.isPending;
  const formDisabled = disabled || isSaving;

  return (
    <form
      className="space-y-4 rounded-lg border border-border bg-card p-4"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
    >
      <div>
        <p className="font-medium">Add delivery address</p>
        <p className="mt-1 text-sm text-muted-foreground">
          We will use this address for your order delivery.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="checkout-address-recipient">Recipient name</Label>
          <Input
            id="checkout-address-recipient"
            autoComplete="name"
            className="mt-2"
            hasError={Boolean(errors.recipientName)}
            disabled={formDisabled}
            {...register("recipientName")}
          />
          {errors.recipientName && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.recipientName.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="checkout-address-phone">Phone number</Label>
          <Input
            id="checkout-address-phone"
            type="tel"
            autoComplete="tel"
            className="mt-2"
            hasError={Boolean(errors.phone)}
            disabled={formDisabled}
            {...register("phone")}
          />
          {errors.phone && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.phone.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="checkout-address-label">Label (optional)</Label>
          <Input
            id="checkout-address-label"
            placeholder="Home, Office..."
            className="mt-2"
            hasError={Boolean(errors.label)}
            disabled={formDisabled}
            {...register("label")}
          />
          {errors.label && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.label.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="checkout-address-line1">Street address</Label>
          <Input
            id="checkout-address-line1"
            autoComplete="address-line1"
            className="mt-2"
            hasError={Boolean(errors.addressLine1)}
            disabled={formDisabled}
            {...register("addressLine1")}
          />
          {errors.addressLine1 && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.addressLine1.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="checkout-address-line2">Apartment, suite (optional)</Label>
          <Input
            id="checkout-address-line2"
            autoComplete="address-line2"
            className="mt-2"
            hasError={Boolean(errors.addressLine2)}
            disabled={formDisabled}
            {...register("addressLine2")}
          />
          {errors.addressLine2 && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.addressLine2.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="checkout-address-city">City</Label>
          <Input
            id="checkout-address-city"
            autoComplete="address-level2"
            className="mt-2"
            hasError={Boolean(errors.city)}
            disabled={formDisabled}
            {...register("city")}
          />
          {errors.city && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.city.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="checkout-address-state">State</Label>
          <Select
            id="checkout-address-state"
            autoComplete="address-level1"
            className="mt-2"
            hasError={Boolean(errors.state)}
            disabled={formDisabled}
            defaultValue=""
            {...register("state")}
          >
            <option value="" disabled>
              Select state
            </option>
            {NIGERIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
          {errors.state && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.state.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="checkout-address-landmark">Landmark (optional)</Label>
          <Input
            id="checkout-address-landmark"
            className="mt-2"
            hasError={Boolean(errors.landmark)}
            disabled={formDisabled}
            {...register("landmark")}
          />
          {errors.landmark && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.landmark.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="checkout-address-instructions">
            Delivery instructions (optional)
          </Label>
          <textarea
            id="checkout-address-instructions"
            rows={3}
            disabled={formDisabled}
            aria-invalid={Boolean(errors.deliveryInstructions) || undefined}
            className={cn(
              "mt-2 w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground transition-colors",
              "placeholder:text-muted-foreground hover:border-brand-300 focus:border-primary focus:outline-none",
              "disabled:cursor-not-allowed disabled:opacity-60",
              errors.deliveryInstructions && "border-destructive focus:border-destructive",
            )}
            {...register("deliveryInstructions")}
          />
          {errors.deliveryInstructions && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.deliveryInstructions.message}
            </p>
          )}
        </div>
      </div>

      {createAddress.isError && (
        <p className="text-sm text-destructive" role="alert">
          {addressErrorMessage(createAddress.error)}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" variant="primary" disabled={formDisabled}>
          {isSaving ? "Saving..." : "Save delivery address"}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            disabled={formDisabled}
            onClick={onCancel}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
