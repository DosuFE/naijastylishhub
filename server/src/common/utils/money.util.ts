/** Converts Naira amounts stored in the database to Paystack kobo (integer). */
export const toKobo = (naira: number): number =>
  Math.round(Number(naira) * 100);

/** Converts Paystack kobo amounts back to Naira with two decimal places. */
export const fromKobo = (kobo: number): number =>
  Number((Number(kobo) / 100).toFixed(2));

export const formatMoneyAmount = (amount: number): string =>
  Number(amount).toFixed(2);
