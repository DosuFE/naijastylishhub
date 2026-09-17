import { registerAs } from '@nestjs/config';

const asBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value === '') {
    return fallback;
  }

  return value.toLowerCase() === 'true';
};

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  ssl: asBoolean(process.env.DATABASE_SSL, true),

  // Schema sync is convenient while the domain model is still moving, but it
  // rewrites live tables. Production must go through generated migrations.
  synchronize:
    asBoolean(process.env.DATABASE_SYNCHRONIZE, false) &&
    process.env.NODE_ENV !== 'production',

  logging: asBoolean(process.env.DATABASE_LOGGING, false),
  maxPoolSize: Number(process.env.DATABASE_MAX_POOL_SIZE) || 20,
}));
