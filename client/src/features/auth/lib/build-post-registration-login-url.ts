import type { RegistrationContext } from "@/features/auth/lib/resolve-registration-context";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

export type PostRegistrationLoginUrlInput = {
  context: RegistrationContext;
  callbackUrl?: string | string[] | undefined;
};

/**
 * Builds the login URL used after successful registration.
 * Only whitelisted, validated query params are included.
 */
export function buildPostRegistrationLoginUrl({
  context,
  callbackUrl,
}: PostRegistrationLoginUrlInput): string {
  const params = new URLSearchParams();
  params.set("registered", "1");

  if (context.intent === "sell") {
    params.set("intent", "sell");

    if (context.planSlug) {
      params.set("plan", context.planSlug);
    }
  }

  const safeCallbackUrl = resolveSafeCallbackUrl(callbackUrl);

  if (safeCallbackUrl !== "/") {
    params.set("callbackUrl", safeCallbackUrl);
  }

  return `/login?${params.toString()}`;
}
