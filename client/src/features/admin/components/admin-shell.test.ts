import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const headerSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "admin-header.tsx"),
  "utf8",
);

describe("AdminHeader mobile navigation", () => {
  it("renders the sidebar inside the mobile sheet", () => {
    expect(headerSource).toContain("AdminSidebar");
    expect(headerSource).toContain("onNavigate={() => setMobileNavOpen(false)}");
  });
});
