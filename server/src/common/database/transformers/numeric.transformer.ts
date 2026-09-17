import { ValueTransformer } from 'typeorm';

/**
 * `pg` returns NUMERIC as a string to avoid silent precision loss. Money is
 * stored as NUMERIC(14,2) for exact arithmetic in the database; this
 * transformer hands JavaScript a plain number, which is safe at that scale.
 */
export const numericTransformer: ValueTransformer = {
  to: (value?: number | null) => value ?? null,
  from: (value?: string | null) =>
    value === null || value === undefined ? null : Number(value),
};
