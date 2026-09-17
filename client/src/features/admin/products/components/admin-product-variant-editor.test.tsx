import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const variantEditorSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "admin-product-variant-editor.tsx"),
  "utf8",
);

describe("AdminProductVariantEditor", () => {
  it("does not expose reservedStock as an editable field", () => {
    expect(variantEditorSource).not.toContain('register(`variants.${index}.reservedStock`)');
    expect(variantEditorSource).toContain("read-only");
  });
});
