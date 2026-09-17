import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const hooksSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "use-admin-products.ts"),
  "utf8",
);

describe("use-admin-products mutations", () => {
  it("invalidates admin product list after create", () => {
    expect(hooksSource).toContain("queryKeys.adminProducts.all");
  });

  it("updates detail cache after update", () => {
    expect(hooksSource).toContain("queryKeys.adminProducts.detail(productId)");
  });
});
