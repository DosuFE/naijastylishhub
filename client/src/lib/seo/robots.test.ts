import { describe, expect, it } from "vitest";

import { siteConfig } from "@/config/site";
import { buildRobots, UTILITY_DISALLOW_PATHS } from "@/lib/seo/robots";

describe("buildRobots", () => {
  it("references the sitemap using the configured site URL", () => {
    expect(buildRobots().sitemap).toBe(`${siteConfig.url}/sitemap.xml`);
  });

  it("disallows utility auth and cart routes", () => {
    const { rules } = buildRobots();

    expect(rules).toMatchObject({
      userAgent: "*",
      allow: "/",
      disallow: [...UTILITY_DISALLOW_PATHS],
    });
    expect(rules.disallow).toContain("/cart");
    expect(rules.disallow).toContain("/login");
    expect(rules.disallow).toContain("/register");
  });

  it("does not disallow public search", () => {
    const { rules } = buildRobots();

    expect(rules.disallow).not.toContain("/search");
  });
});
