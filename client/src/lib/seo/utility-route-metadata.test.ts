import { describe, expect, it } from "vitest";

import { metadata as cartMetadata } from "@/app/cart/page";
import { metadata as loginMetadata } from "@/app/login/page";
import { metadata as registerMetadata } from "@/app/register/page";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

describe("utility route metadata", () => {
  it("marks cart as noindex", () => {
    expect(cartMetadata.robots).toEqual(NOINDEX_FOLLOW_ROBOTS);
  });

  it("marks login as noindex", () => {
    expect(loginMetadata.robots).toEqual(NOINDEX_FOLLOW_ROBOTS);
  });

  it("marks register as noindex", () => {
    expect(registerMetadata.robots).toEqual(NOINDEX_FOLLOW_ROBOTS);
  });
});
