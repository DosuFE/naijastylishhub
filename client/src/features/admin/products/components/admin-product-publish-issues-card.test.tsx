import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AdminProductPublishIssuesCard } from "@/features/admin/products/components/admin-product-publish-issues-card";

describe("AdminProductPublishIssuesCard", () => {
  it("renders each publish blocker", () => {
    const html = renderToStaticMarkup(
      <AdminProductPublishIssuesCard
        issues={["Add at least one photograph", "Set a price above zero"]}
      />,
    );

    expect(html).toContain("Product cannot be published yet");
    expect(html).toContain("Add at least one photograph");
    expect(html).toContain("Set a price above zero");
  });

  it("renders nothing when there are no issues", () => {
    const html = renderToStaticMarkup(
      <AdminProductPublishIssuesCard issues={[]} />,
    );

    expect(html).toBe("");
  });
});
