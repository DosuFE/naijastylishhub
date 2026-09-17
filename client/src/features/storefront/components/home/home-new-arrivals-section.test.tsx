import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { catalogRoutes } from "@/config/catalog-routes";

vi.mock("@/features/catalog/components/product-list-sections", () => ({
  ProductListShelf: () => null,
}));

import {
  HOME_NEW_ARRIVALS_SEE_ALL_HREF,
  HomeNewArrivalsSection,
} from "./home-new-arrivals-section";

describe("HomeNewArrivalsSection see all link", () => {
  it("points See all at the newest-products search URL", () => {
    expect(HOME_NEW_ARRIVALS_SEE_ALL_HREF).toBe(
      "/search?sortBy=createdAt&sortOrder=DESC",
    );
    expect(HOME_NEW_ARRIVALS_SEE_ALL_HREF).toBe(
      catalogRoutes.search({ sortBy: "createdAt", sortOrder: "DESC" }),
    );

    const html = renderToStaticMarkup(<HomeNewArrivalsSection />);

    expect(html).toContain("See all");
    expect(html).toContain(
      'href="/search?sortBy=createdAt&amp;sortOrder=DESC"',
    );
  });

  it("does not reference the removed /new-in route", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "home-new-arrivals-section.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).not.toContain('href="/new-in"');
    expect(source).not.toContain("href='/new-in'");
  });
});
