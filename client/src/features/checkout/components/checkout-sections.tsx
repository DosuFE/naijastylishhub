"use client";

import { Button } from "@/components/ui/button";
import { CheckoutAddressForm } from "@/features/checkout/components/checkout-address-form";
import { cn, formatNaira } from "@/lib/utils";
import type { Address } from "@/types/address";

export function CheckoutAddressSection({
  addresses,
  selectedAddressId,
  onSelectAddress,
  disabled = false,
  showAddForm,
  onShowAddForm,
  onHideAddForm,
  onAddressCreated,
  addressSavedMessage = false,
}: {
  addresses: Address[];
  selectedAddressId: string | null;
  onSelectAddress: (addressId: string) => void;
  disabled?: boolean;
  showAddForm: boolean;
  onShowAddForm: () => void;
  onHideAddForm: () => void;
  onAddressCreated: (address: Address) => void;
  addressSavedMessage?: boolean;
}) {
  const isFirstAddress = addresses.length === 0;

  if (showAddForm) {
    return (
      <CheckoutAddressForm
        isFirstAddress={isFirstAddress}
        disabled={disabled}
        onAddressCreated={onAddressCreated}
        onCancel={isFirstAddress ? undefined : onHideAddForm}
      />
    );
  }

  if (!addresses.length) {
    return (
      <div className="rounded-lg border border-border bg-secondary/40 px-4 py-4 text-sm">
        <p className="font-medium">No saved delivery address</p>
        <p className="mt-1 text-muted-foreground">
          Add a delivery address to continue with checkout.
        </p>
        <Button
          type="button"
          variant="primary"
          className="mt-4"
          disabled={disabled}
          onClick={onShowAddForm}
        >
          Add delivery address
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {addressSavedMessage ? (
        <p className="rounded-lg border border-success/40 bg-success-soft px-4 py-3 text-sm text-success" role="status">
          Delivery address saved and selected.
        </p>
      ) : null}

      {addresses.map((address) => {
        const selected = selectedAddressId === address.id;

        return (
          <label
            key={address.id}
            className={cn(
              "flex cursor-pointer gap-3 rounded-lg border px-4 py-4 text-sm transition-colors",
              selected
                ? "border-primary bg-primary/5"
                : "border-border bg-background hover:border-primary/40",
              disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <input
              type="radio"
              name="checkout-address"
              value={address.id}
              checked={selected}
              disabled={disabled}
              className="mt-1 size-4 accent-primary"
              onChange={() => onSelectAddress(address.id)}
            />
            <span className="min-w-0 flex-1">
              <span className="font-medium">
                {address.label ?? "Delivery address"}
                {address.isDefault ? " · Default" : ""}
              </span>
              <span className="mt-1 block text-muted-foreground">
                {address.recipientName} · {address.phone}
              </span>
              <span className="mt-1 block text-muted-foreground">
                {address.addressLine1}
                {address.addressLine2 ? `, ${address.addressLine2}` : ""},{" "}
                {address.city}, {address.state}
              </span>
            </span>
          </label>
        );
      })}

      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={onShowAddForm}
      >
        Add another address
      </Button>
    </div>
  );
}

export function CheckoutOrderSummary({
  itemCount,
  subtotal,
  shipping,
  total,
}: {
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
}) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">
          Items ({itemCount})
        </span>
        <span>{formatNaira(subtotal)}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Delivery</span>
        <span>{formatNaira(shipping)}</span>
      </div>
      <div className="flex items-center justify-between border-t border-border pt-3 font-display text-lg font-bold">
        <span>Total</span>
        <span>{formatNaira(total)}</span>
      </div>
    </div>
  );
}
