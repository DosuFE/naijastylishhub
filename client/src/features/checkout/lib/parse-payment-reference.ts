export function parsePaymentReference(
  value: string | string[] | null | undefined,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();

  return trimmed ? trimmed : null;
}

export function parsePaymentReferenceFromSearchParams(
  getParam: (name: string) => string | null,
): string | null {
  return parsePaymentReference(getParam("reference") ?? getParam("trxref"));
}
