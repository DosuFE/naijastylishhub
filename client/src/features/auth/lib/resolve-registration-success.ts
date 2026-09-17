/**
 * Returns true only when registration explicitly succeeded via query flag.
 * Arbitrary values such as registered=0 must not show success UI.
 */
export function resolveRegistrationSuccess(
  value: string | string[] | undefined,
): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "1";
}
