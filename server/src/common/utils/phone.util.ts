import { NIGERIAN_PHONE_REGEX } from '../constants/nigeria.constant';

/**
 * Normalises the many ways a Nigerian number is typed into a single E.164
 * form, so `users.phone` stays uniquely indexable.
 */
export const normalizeNigerianPhone = (phone: string): string | null => {
  const digitsOnly = phone.replace(/[\s()-]/g, '');

  if (!NIGERIAN_PHONE_REGEX.test(digitsOnly)) {
    return null;
  }

  const nationalNumber = digitsOnly
    .replace(/^\+?234/, '')
    .replace(/^0/, '')
    .slice(-10);

  return `+234${nationalNumber}`;
};

export const isValidNigerianPhone = (phone: string): boolean =>
  normalizeNigerianPhone(phone) !== null;
