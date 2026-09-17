import { randomBytes } from 'crypto';

/**
 * Builds a URL-safe slug. Product URLs are SEO-critical
 * (`/products/male/agbada/royal-blue-agbada`), so this must stay stable and
 * ASCII-only.
 */
export const slugify = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Appends short entropy so concurrent inserts cannot collide on a slug. */
export const slugifyUnique = (value: string): string =>
  `${slugify(value)}-${randomBytes(3).toString('hex')}`;
