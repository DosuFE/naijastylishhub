import { execSync } from 'child_process';

import { config } from 'dotenv';

config();

const benchmarkUrl = process.env.BENCHMARK_DATABASE_URL?.trim();
const devUrl = process.env.DATABASE_URL?.trim();

if (!benchmarkUrl) {
  throw new Error('BENCHMARK_DATABASE_URL is required');
}

if (benchmarkUrl === devUrl) {
  throw new Error('Refusing to run: BENCHMARK_DATABASE_URL equals DATABASE_URL');
}

console.log('Applying migrations to BENCHMARK_DATABASE_URL only...');

execSync('npm run migration:run', {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: benchmarkUrl,
  },
});

console.log('Migration complete on benchmark database.');
