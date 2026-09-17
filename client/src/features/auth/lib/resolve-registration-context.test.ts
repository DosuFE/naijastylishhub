import { describe, expect, it } from "vitest";

import {
  registrationShellCopy,
  resolveRegistrationContext,
} from "@/features/auth/lib/resolve-registration-context";

describe("resolveRegistrationContext", () => {
  it("returns buyer context by default", () => {
    expect(resolveRegistrationContext({})).toEqual({
      intent: null,
      planSlug: null,
      planName: null,
    });
  });

  it("accepts sell intent without a plan", () => {
    expect(resolveRegistrationContext({ intent: "sell" })).toEqual({
      intent: "sell",
      planSlug: null,
      planName: null,
    });
  });

  it("accepts known sell plans", () => {
    expect(
      resolveRegistrationContext({ intent: "sell", plan: "shop" }),
    ).toEqual({
      intent: "sell",
      planSlug: "shop",
      planName: "Shop",
    });
  });

  it("ignores unknown intents and plans", () => {
    expect(
      resolveRegistrationContext({ intent: "buy", plan: "premium" }),
    ).toEqual({
      intent: null,
      planSlug: null,
      planName: null,
    });

    expect(
      resolveRegistrationContext({ intent: "sell", plan: "premium" }),
    ).toEqual({
      intent: "sell",
      planSlug: null,
      planName: null,
    });
  });
});

describe("registrationShellCopy", () => {
  it("describes seller plan selection", () => {
    const copy = registrationShellCopy({
      intent: "sell",
      planSlug: "stall",
      planName: "Stall",
    });

    expect(copy.title).toContain("seller");
    expect(copy.description).toContain("Stall");
  });
});
