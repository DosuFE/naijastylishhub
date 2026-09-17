import { describe, expect, it } from "vitest";

import {
  homeMetadata,
  homePageDescription,
  homePageTitle,
} from "@/features/storefront/lib/home-metadata";

describe("homeMetadata", () => {
  it("uses a home-specific absolute title", () => {
    expect(homePageTitle).toBe("NaijaStyleHub — Buy and sell Nigerian fashion");
    expect(homeMetadata.title).toEqual({ absolute: homePageTitle });
  });

  it("uses a concise marketplace description", () => {
    expect(homePageDescription).toContain("Nigerian designers");
    expect(homeMetadata.description).toBe(homePageDescription);
  });

  it("sets canonical and open graph metadata for the home route", () => {
    expect(homeMetadata.alternates).toEqual({ canonical: "/" });
    expect(homeMetadata.openGraph).toMatchObject({
      type: "website",
      url: "/",
      title: homePageTitle,
      description: homePageDescription,
      siteName: "NaijaStyleHub",
    });
  });
});
