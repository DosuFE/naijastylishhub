/**
 * HP-8.4E — Benchmark index inventory + targeted EXPLAIN validation.
 */
import { writeFileSync } from 'fs';
import { join } from 'path';

import { config } from 'dotenv';
import pg from 'pg';

config();

const { Client } = pg;

const VISIBILITY_JOINS = `
  FROM products product
  INNER JOIN categories category
    ON category.id = product."categoryId" AND category."isActive" = true
  LEFT JOIN designers designer ON designer.id = product."designerId"
  WHERE product.status = 'active'
    AND (product."designerId" IS NULL OR designer.status = 'approved')
`;

async function explain(client, label, sql, params = []) {
  const result = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ${sql}`, params);
  const text = result.rows.map((r) => r['QUERY PLAN']).join('\n');
  const executionMs = Number(text.match(/Execution Time: ([\d.]+) ms/)?.[1] ?? NaN);
  const indexes = [...text.matchAll(/(?:Index Scan using|Bitmap Index Scan on) (\S+)/g)].map((m) => m[1]);
  return { label, executionMs, indexes: [...new Set(indexes)], snippet: text.split('\n').slice(0, 6).join('\n') };
}

const benchmarkUrl = process.env.BENCHMARK_DATABASE_URL?.trim();
const devUrl = process.env.DATABASE_URL?.trim();
if (!benchmarkUrl) throw new Error('BENCHMARK_DATABASE_URL required');
if (benchmarkUrl === devUrl) throw new Error('Refusing: URLs equal');

const client = new Client({ connectionString: benchmarkUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const lines = ['HP-8.4E VERIFICATION', ''];

const trgm = await client.query(
  `SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') AS ok`,
);
const indexes = await client.query(`
  SELECT c.relname,
         pg_size_pretty(pg_relation_size(c.oid)) AS size,
         am.amname AS method,
         pg_get_indexdef(c.oid) AS def
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_am am ON am.oid = c.relam
  WHERE n.nspname = 'public' AND c.relkind = 'i'
    AND c.relname IN (
      'idx_products_active_created_at_id',
      'idx_products_name_trgm',
      'idx_products_short_description_trgm',
      'idx_products_description_trgm',
      'idx_products_effective_price_active'
    )
  ORDER BY c.relname
`);

lines.push('=== INDEX INVENTORY ===');
lines.push(`pg_trgm: ${trgm.rows[0].ok}`);
lines.push(JSON.stringify(indexes.rows, null, 2));

const explains = [];

explains.push(await explain(client, 'default catalog', `
  SELECT DISTINCT product.id, product."createdAt" AS sortValue
  ${VISIBILITY_JOINS}
  ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
`));

const menIds = (await client.query(`
  SELECT id FROM categories WHERE "isActive" = true
    AND (slug = 'men' OR path LIKE 'men/%')
`)).rows.map((r) => r.id);

explains.push(await explain(client, 'category descendants', `
  SELECT DISTINCT product.id, product."createdAt" AS sortValue
  ${VISIBILITY_JOINS} AND product."categoryId" = ANY($1::uuid[])
  ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
`, [menIds]));

explains.push(await explain(client, 'inStockOnly', `
  SELECT DISTINCT product.id, product."createdAt" AS sortValue
  ${VISIBILITY_JOINS} AND (product."totalStock" - product."reservedStock") > 0
  ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
`));

explains.push(await explain(client, 'featured', `
  SELECT DISTINCT product.id, product."createdAt" AS sortValue
  ${VISIBILITY_JOINS} AND product."isFeatured" = true
  ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
`));

for (const [term, pattern] of [
  ['agbada', '%agbada%'],
  ['ankara', '%ankara%'],
  ['rare', '%hp84-rare-brocade%'],
]) {
  explains.push(await explain(client, `search LIMIT 12 ${term}`, `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
      AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
    ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
  `, [pattern]));

  explains.push(await explain(client, `search COUNT ${term}`, `
    SELECT COUNT(*)::int ${VISIBILITY_JOINS}
      AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
  `, [pattern]));
}

explains.push(await explain(client, 'price + createdAt', `
  SELECT DISTINCT product.id, product."createdAt" AS sortValue
  ${VISIBILITY_JOINS}
    AND COALESCE(product."discountPrice", product."basePrice") >= 50000
    AND COALESCE(product."discountPrice", product."basePrice") <= 150000
  ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12
`));

lines.push('=== EXPLAIN ===');
for (const e of explains) {
  lines.push(JSON.stringify(e, null, 2));
  lines.push('');
}

const out = join(process.cwd(), 'hp84e-verify-output.txt');
writeFileSync(out, lines.join('\n'));
console.log(lines.join('\n'));
console.log(`Wrote ${out}`);

await client.end();
