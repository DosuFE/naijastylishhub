/**
 * Returns true only when password reset explicitly succeeded via query flag.
 * Arbitrary values such as reset=0 must not show success UI.
 */
export function resolvePasswordResetSuccess(
  value: string | string[] | undefined,
): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1";
}
