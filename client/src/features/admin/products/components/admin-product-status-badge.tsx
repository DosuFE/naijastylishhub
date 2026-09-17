import { Badge } from "@/components/ui/badge";
import { adminProductStatusLabel } from "@/features/admin/products/lib/admin-product-display";
import type { ProductStatus } from "@/types/product";

function statusVariant(status: ProductStatus) {
  switch (status) {
    case "active":
      return "success" as const;
    case "draft":
      return "outline" as const;
    case "out_of_stock":
      return "warning" as const;
    case "archived":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

export function AdminProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge variant={statusVariant(status)}>{adminProductStatusLabel(status)}</Badge>
  );
}
