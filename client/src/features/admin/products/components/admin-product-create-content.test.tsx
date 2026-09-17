import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const createSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "admin-product-create-content.tsx"),
  "utf8",
);

describe("AdminProductCreateContent", () => {
  it("requires sellerUserId in the create schema defaults", () => {
    expect(createSource).toContain("sellerUserId");
    expect(createSource).toContain("adminProductCreateSchema");
  });

  it("disables submit while mutation is pending", () => {
    expect(createSource).toContain("disabled={pending}");
    expect(createSource).toContain("Creating…");
  });
});
