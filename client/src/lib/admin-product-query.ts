import type { AdminProductListQuery } from "@/types/admin-product";

export function stableAdminProductParams(
  params: AdminProductListQuery = {},
): string {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .sort(([left], [right]) => left.localeCompare(right));

  return JSON.stringify(Object.fromEntries(entries));
}
