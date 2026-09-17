import type { ProductStatus } from "@/types/product";

export function formatAdminProductDate(iso: string): string {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function adminProductStatusLabel(status: ProductStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "active":
      return "Published";
    case "out_of_stock":
      return "Out of stock";
    case "archived":
      return "Archived";
    default:
      return status;
  }
}

export function sellerDisplayName(input: {
  firstName: string;
  lastName: string;
  email: string | null;
}): string {
  const name = `${input.firstName} ${input.lastName}`.trim();

  if (input.email) {
    return `${name} (${input.email})`;
  }

  return name;
}
