/**
 * HP-8.4E — Re-apply migration 1735123456795 on benchmark DB only.
 * Reverts then re-runs so the updated promotion set replaces prior HP-8.4C state.
 */
import { execSync } from 'child_process';

import { config } from 'dotenv';
import pg from 'pg';

config();

const benchmarkUrl = process.env.BENCHMARK_DATABASE_URL?.trim();
const devUrl = process.env.DATABASE_URL?.trim();

if (!benchmarkUrl) throw new Error('BENCHMARK_DATABASE_URL is required');
if (benchmarkUrl === devUrl) {
  throw new Error('Refusing: BENCHMARK_DATABASE_URL equals DATABASE_URL');
}

const env = { ...process.env, DATABASE_URL: benchmarkUrl };

console.log('HP-8.4E benchmark sync: reverting migration 1735123456795...');
execSync('npm run migration:revert', { stdio: 'inherit', env });

const client = new pg.Client({
  connectionString: benchmarkUrl,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

// Remove deferred index if left from prior HP-8.4C apply (not in final down()).
await client.query(`DROP INDEX IF EXISTS "idx_products_effective_price_active"`);
console.log('Dropped deferred idx_products_effective_price_active if present.');

await client.end();

console.log('HP-8.4E benchmark sync: re-running migration...');
execSync('npm run migration:run', { stdio: 'inherit', env });

console.log('HP-8.4E benchmark sync complete.');
