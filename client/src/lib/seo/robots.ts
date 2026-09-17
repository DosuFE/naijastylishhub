import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

const UTILITY_DISALLOW_PATHS = ["/cart", "/login", "/register"] as const;

export function buildRobots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...UTILITY_DISALLOW_PATHS],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}

export { UTILITY_DISALLOW_PATHS };
