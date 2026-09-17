import { EntityManager } from 'typeorm';

import { ProductFulfilmentType } from '../../../common/enums/product.enum';

/** Only ready-to-wear listings are inventory-constrained at checkout time. */
export const isInventoryConstrained = (
  fulfilmentType: ProductFulfilmentType | string,
): boolean =>
  (fulfilmentType as ProductFulfilmentType) ===
  ProductFulfilmentType.READY_TO_WEAR;

export const sortByVariantId = <T extends { variantId: string }>(
  items: T[],
): T[] =>
  [...items].sort((left, right) =>
    left.variantId.localeCompare(right.variantId),
  );

export const rollupProductInventory = async (
  manager: EntityManager,
  productIds: Iterable<string>,
): Promise<void> => {
  const uniqueProductIds = [...new Set(productIds)];

  if (!uniqueProductIds.length) {
    return;
  }

  await manager.query(
    `
      UPDATE products AS product
      SET
        "totalStock" = COALESCE(variant_totals.stock_sum, 0),
        "reservedStock" = COALESCE(variant_totals.reserved_sum, 0),
        "updatedAt" = NOW()
      FROM (
        SELECT
          variant."productId" AS product_id,
          SUM(variant.stock) AS stock_sum,
          SUM(variant."reservedStock") AS reserved_sum
        FROM product_variants AS variant
        WHERE variant."productId" = ANY($1::uuid[])
        GROUP BY variant."productId"
      ) AS variant_totals
      WHERE product.id = variant_totals.product_id
    `,
    [uniqueProductIds],
  );
};
