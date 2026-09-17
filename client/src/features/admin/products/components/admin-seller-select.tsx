"use client";

import { useMemo } from "react";

import { Label, Select } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { useAdminDesignerUsers } from "@/features/admin/products/hooks/use-admin-products";
import { sellerDisplayName } from "@/features/admin/products/lib/admin-product-display";

export function AdminSellerSelect({
  value,
  onChange,
  error,
  disabled,
}: {
  value: string;
  onChange: (sellerUserId: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const { data, isLoading, isError } = useAdminDesignerUsers(
    { page: 1, limit: 100, sortOrder: "DESC" },
    true,
  );

  const designerUsers = useMemo(
    () => data?.items.filter((user) => user.role === "designer" && user.isActive) ?? [],
    [data?.items],
  );

  if (isError) {
    return (
      <div className="space-y-1.5">
        <Label htmlFor="sellerUserId">Seller (user id)</Label>
        <Input
          id="sellerUserId"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="00000000-0000-0000-0000-000000000000"
          hasError={Boolean(error)}
          disabled={disabled}
        />
        <p className="text-xs text-muted-foreground">
          Designer user list unavailable. Enter the storefront owner&apos;s user UUID
          manually.
        </p>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor="sellerUserId">Seller</Label>
      <Select
        id="sellerUserId"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        hasError={Boolean(error)}
        disabled={disabled || isLoading}
      >
        <option value="">
          {isLoading ? "Loading designers…" : "Select a designer account"}
        </option>
        {designerUsers.map((user) => (
          <option key={user.id} value={user.id}>
            {sellerDisplayName(user)}
          </option>
        ))}
      </Select>
      <p className="text-xs text-muted-foreground">
        Only active designer accounts from admin user directory are listed (first 100).
      </p>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
