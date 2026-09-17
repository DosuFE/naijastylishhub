import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';

import { ENTITIES } from './entities';

config();

const sslEnabled =
  process.env.DATABASE_SSL === undefined ||
  process.env.DATABASE_SSL === '' ||
  process.env.DATABASE_SSL.toLowerCase() === 'true';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  ssl: sslEnabled ? { rejectUnauthorized: false } : false,
  entities: ENTITIES,
  migrations: ['src/database/migrations/[0-9]*.{ts,js}'],
});
