import { describe, expect, it, vi } from "vitest";

import {
  getProfileDisplayName,
  getProfileInitials,
  handleAccountSignOut,
  resolveHeaderAuthPresentation,
} from "@/features/auth/lib/profile-display";

const profile = {
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada@example.com",
};

describe("resolveHeaderAuthPresentation", () => {
  it("returns guest state when unauthenticated", () => {
    expect(
      resolveHeaderAuthPresentation({
        isAuthenticated: false,
        profile: undefined,
        isProfileLoading: false,
        isProfileError: false,
      }),
    ).toEqual({ kind: "guest" });
  });

  it("returns loading state while profile is first fetched", () => {
    expect(
      resolveHeaderAuthPresentation({
        isAuthenticated: true,
        profile: undefined,
        isProfileLoading: true,
        isProfileError: false,
      }),
    ).toEqual({ kind: "authenticated-loading" });
  });

  it("returns profile state when authenticated data is available", () => {
    expect(
      resolveHeaderAuthPresentation({
        isAuthenticated: true,
        profile,
        isProfileLoading: false,
        isProfileError: false,
      }),
    ).toEqual({
      kind: "authenticated-profile",
      displayName: "Ada Okafor",
      email: "ada@example.com",
    });
  });

  it("returns a safe fallback when profile loading fails", () => {
    expect(
      resolveHeaderAuthPresentation({
        isAuthenticated: true,
        profile: undefined,
        isProfileLoading: false,
        isProfileError: true,
      }),
    ).toEqual({ kind: "authenticated-fallback" });
  });

  it("transitions to guest after sign-out", () => {
    expect(
      resolveHeaderAuthPresentation({
        isAuthenticated: false,
        profile: undefined,
        isProfileLoading: false,
        isProfileError: false,
      }).kind,
    ).toBe("guest");
  });
});

describe("profile display helpers", () => {
  it("builds a display name from profile fields", () => {
    expect(getProfileDisplayName(profile)).toBe("Ada Okafor");
    expect(getProfileDisplayName({ ...profile, firstName: "", lastName: "" })).toBe(
      "ada@example.com",
    );
  });

  it("builds initials for the account trigger", () => {
    expect(getProfileInitials(profile)).toBe("AO");
    expect(getProfileInitials(undefined)).toBe("A");
  });
});

describe("header sign-out handler", () => {
  it("invokes the existing logout mutation", () => {
    const mutate = vi.fn();

    handleAccountSignOut(mutate);

    expect(mutate).toHaveBeenCalledOnce();
  });
});
