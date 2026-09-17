import type { AuthUser } from "@/types/auth";

export function handleAccountSignOut(mutate: () => void) {
  mutate();
}

export type HeaderAuthPresentation =
  | { kind: "guest" }
  | { kind: "authenticated-loading" }
  | { kind: "authenticated-profile"; displayName: string; email: string }
  | { kind: "authenticated-fallback" };

type ProfileLike = Pick<AuthUser, "firstName" | "lastName" | "email">;

export function getProfileDisplayName(profile: ProfileLike | undefined | null): string {
  if (!profile) {
    return "Account";
  }

  const name = [profile.firstName, profile.lastName]
    .filter(Boolean)
    .join(" ")
    .trim();

  return name || profile.email || "Account";
}

export function getProfileInitials(profile: ProfileLike | undefined | null): string {
  if (!profile) {
    return "A";
  }

  const first = profile.firstName?.trim().charAt(0) ?? "";
  const last = profile.lastName?.trim().charAt(0) ?? "";

  if (first && last) {
    return `${first}${last}`.toUpperCase();
  }

  if (first) {
    return first.toUpperCase();
  }

  return profile.email?.charAt(0).toUpperCase() ?? "A";
}

export function resolveHeaderAuthPresentation(input: {
  isAuthenticated: boolean;
  profile: ProfileLike | undefined;
  isProfileLoading: boolean;
  isProfileError: boolean;
}): HeaderAuthPresentation {
  if (!input.isAuthenticated) {
    return { kind: "guest" };
  }

  if (input.isProfileLoading && !input.profile) {
    return { kind: "authenticated-loading" };
  }

  if (input.profile) {
    return {
      kind: "authenticated-profile",
      displayName: getProfileDisplayName(input.profile),
      email: input.profile.email,
    };
  }

  if (input.isProfileError) {
    return { kind: "authenticated-fallback" };
  }

  return { kind: "authenticated-fallback" };
}
