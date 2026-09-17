import { ColumnOptions } from 'typeorm';

import { numericTransformer } from './transformers/numeric.transformer';

/** Money column preset. Every amount in the platform must use this. */
export const moneyColumn = (
  options: Partial<ColumnOptions> = {},
): ColumnOptions => ({
  type: 'numeric',
  precision: 14,
  scale: 2,
  transformer: numericTransformer,
  ...options,
});

/** Timestamps are stored with a timezone so multi-region hosts stay consistent. */
export const timestampColumn = (
  options: Partial<ColumnOptions> = {},
): ColumnOptions => ({
  type: 'timestamptz',
  ...options,
});
