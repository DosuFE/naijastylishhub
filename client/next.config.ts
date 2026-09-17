import type { NextConfig } from "next";

import { buildProductImageRemotePatterns } from "./src/lib/product-image-remote-patterns";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: buildProductImageRemotePatterns(
      process.env.NEXT_PUBLIC_API_URL,
    ),
    // Next.js 16 rejects localhost/private IPs unless explicitly allowed.
    // Local catalog media is served from the API origin during development.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
