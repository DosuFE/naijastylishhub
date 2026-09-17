/**
 * HP-8.4D read-only benchmark investigation (BENCHMARK_DATABASE_URL only).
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

function parseExplain(label, rows) {
  const text = rows.map((r) => r['QUERY PLAN']).join('\n');
  const planningMatch = text.match(/Planning Time: ([\d.]+) ms/);
  const executionMatch = text.match(/Execution Time: ([\d.]+) ms/);
  const indexMatches = [...text.matchAll(/Index Scan using (\S+)/g)].map((m) => m[1]);
  const bitmapMatches = [...text.matchAll(/Bitmap Index Scan on (\S+)/g)].map((m) => m[1]);
  const scanMatches = [...text.matchAll(/(Parallel )?Seq Scan on (\S+)/g)].map((m) => m[0]);
  const limitMatch = text.match(/^Limit .*?rows=([\d.]+)/m);
  const removedMatch = text.match(/Rows Removed by Filter: (\d+)/);
  const buffersMatch = text.match(/Buffers: shared hit=(\d+)(?: read=(\d+))?/);

  const interesting = text
    .split('\n')
    .filter(
      (line) =>
        /Limit|Index Scan|Bitmap|Seq Scan|Sort|Gather|Rows Removed|Filter:/.test(line) &&
        !line.includes('Planning'),
    )
    .slice(0, 8)
    .join('\n');

  return {
    label,
    planningMs: planningMatch ? Number(planningMatch[1]) : null,
    executionMs: executionMatch ? Number(executionMatch[1]) : null,
    indexUsed: [...new Set([...indexMatches, ...bitmapMatches])],
    scanTypes: [...new Set(scanMatches)],
    rowsReturned: limitMatch ? Number(limitMatch[1]) : null,
    rowsRemovedByFilter: removedMatch ? Number(removedMatch[1]) : null,
    buffersHit: buffersMatch ? Number(buffersMatch[1]) : null,
    buffersRead: buffersMatch?.[2] ? Number(buffersMatch[2]) : null,
    planSnippet: interesting,
  };
}

async function explain(client, label, sql, params = []) {
  const result = await client.query(`EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ${sql}`, params);
  return parseExplain(label, result.rows);
}

async function main() {
  const benchmarkUrl = process.env.BENCHMARK_DATABASE_URL?.trim();
  const devUrl = process.env.DATABASE_URL?.trim();

  if (!benchmarkUrl) throw new Error('BENCHMARK_DATABASE_URL is required');
  if (benchmarkUrl === devUrl) throw new Error('Refusing: BENCHMARK_DATABASE_URL equals DATABASE_URL');

  const client = new Client({
    connectionString: benchmarkUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  const results = [];
  const lines = ['HP-8.4D READ-ONLY INVESTIGATION', ''];

  const sizes = await client.query(`
    SELECT c.relname AS index_name,
           pg_size_pretty(pg_relation_size(c.oid)) AS index_size,
           pg_relation_size(c.oid)::bigint AS index_bytes
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'i'
      AND c.relname IN (
        'idx_products_active_created_at_id',
        'idx_products_name_trgm',
        'idx_products_short_description_trgm',
        'idx_products_description_trgm',
        'idx_products_effective_price_active',
        'idx_products_price'
      )
    ORDER BY pg_relation_size(c.oid) DESC
  `);
  const tableSize = await client.query(`
    SELECT pg_size_pretty(pg_relation_size('products'::regclass)) AS table_size,
           pg_relation_size('products'::regclass)::bigint AS table_bytes
  `);
  const totalHp84 = sizes.rows.reduce((sum, row) => sum + Number(row.index_bytes), 0);
  lines.push('=== D5 INDEX SIZES ===');
  lines.push(
    JSON.stringify(
      {
        table: tableSize.rows[0],
        hp84_indexes: sizes.rows,
        hp84_total_bytes: totalHp84,
        hp84_total_pretty: `${(totalHp84 / 1024 / 1024).toFixed(1)} MB`,
      },
      null,
      2,
    ),
  );
  lines.push('');

  const searchTerms = {
    agbada: '%agbada%',
    ankara: '%ankara%',
    rare: '%hp84-rare-brocade%',
  };

  lines.push('=== D1 EFFECTIVE PRICE ===');

  results.push(
    await explain(
      client,
      'D1-A Audit sortBy=basePrice',
      `
      SELECT DISTINCT product.id, product."basePrice" AS sortValue
      ${VISIBILITY_JOINS}
        AND COALESCE(product."discountPrice", product."basePrice") >= 50000
        AND COALESCE(product."discountPrice", product."basePrice") <= 150000
      ORDER BY product."basePrice" DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );

  results.push(
    await explain(
      client,
      'D1-A2 Production default sortBy=createdAt + price',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND COALESCE(product."discountPrice", product."basePrice") >= 50000
        AND COALESCE(product."discountPrice", product."basePrice") <= 150000
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );

  results.push(
    await explain(
      client,
      'D1-D basePrice filter only',
      `
      SELECT DISTINCT product.id, product."basePrice" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."basePrice" >= 50000
        AND product."basePrice" <= 150000
      ORDER BY product."basePrice" DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );

  await client.query('BEGIN');
  await client.query(`
    CREATE INDEX "_hp84d_hypo_effective_price_sort"
    ON products ((COALESCE("discountPrice", "basePrice")) DESC, "id" DESC)
    WHERE status = 'active'::products_status_enum
  `);
  results.push(
    await explain(
      client,
      'D1-B Hypothetical effective-price sort index (txn)',
      `
      SELECT DISTINCT product.id,
        COALESCE(product."discountPrice", product."basePrice") AS sortValue
      ${VISIBILITY_JOINS}
        AND COALESCE(product."discountPrice", product."basePrice") >= 50000
        AND COALESCE(product."discountPrice", product."basePrice") <= 150000
      ORDER BY COALESCE(product."discountPrice", product."basePrice") DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );
  await client.query('ROLLBACK');

  results.push(
    await explain(
      client,
      'D1-C ORDER BY effective price (existing indexes only)',
      `
      SELECT DISTINCT product.id,
        COALESCE(product."discountPrice", product."basePrice") AS sortValue
      ${VISIBILITY_JOINS}
        AND COALESCE(product."discountPrice", product."basePrice") >= 50000
        AND COALESCE(product."discountPrice", product."basePrice") <= 150000
      ORDER BY COALESCE(product."discountPrice", product."basePrice") DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );

  results.push(
    await explain(
      client,
      'D1-Count effective price matches',
      `
      SELECT COUNT(*)::int AS cnt
      ${VISIBILITY_JOINS}
        AND COALESCE(product."discountPrice", product."basePrice") >= 50000
        AND COALESCE(product."discountPrice", product."basePrice") <= 150000
      `,
    ),
  );

  lines.push('=== D2 SEARCH / pg_trgm ===');

  for (const [term, pattern] of Object.entries(searchTerms)) {
    results.push(
      await explain(
        client,
        `D2-${term}-D production LIMIT 12`,
        `
        SELECT DISTINCT product.id, product."createdAt" AS sortValue
        ${VISIBILITY_JOINS}
          AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
        ORDER BY product."createdAt" DESC, product.id DESC
        LIMIT 12
        `,
        [pattern],
      ),
    );

    results.push(
      await explain(
        client,
        `D2-${term}-A no ORDER BY LIMIT 12`,
        `
        SELECT product.id
        ${VISIBILITY_JOINS}
          AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
        LIMIT 12
        `,
        [pattern],
      ),
    );

    results.push(
      await explain(
        client,
        `D2-${term}-B LIMIT 5000 createdAt`,
        `
        SELECT DISTINCT product.id, product."createdAt" AS sortValue
        ${VISIBILITY_JOINS}
          AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
        ORDER BY product."createdAt" DESC, product.id DESC
        LIMIT 5000
        `,
        [pattern],
      ),
    );

    results.push(
      await explain(
        client,
        `D2-${term}-C count all`,
        `
        SELECT COUNT(*)::int
        ${VISIBILITY_JOINS}
          AND (product.name ILIKE $1 OR product."shortDescription" ILIKE $1 OR product.description ILIKE $1)
        `,
        [pattern],
      ),
    );

    results.push(
      await explain(
        client,
        `D2-${term}-name-only count`,
        `
        SELECT COUNT(*)::int
        ${VISIBILITY_JOINS}
          AND product.name ILIKE $1
        `,
        [pattern],
      ),
    );
  }

  lines.push('=== D4 createdAt INDEX REGRESSION ===');

  const regressionQueries = [
    [
      'D4-default catalog',
      `SELECT DISTINCT product.id, product."createdAt" AS sortValue ${VISIBILITY_JOINS} ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12`,
      [],
    ],
    [
      'D4-inStockOnly',
      `SELECT DISTINCT product.id, product."createdAt" AS sortValue ${VISIBILITY_JOINS} AND (product."totalStock" - product."reservedStock") > 0 ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12`,
      [],
    ],
    [
      'D4-featured',
      `SELECT DISTINCT product.id, product."createdAt" AS sortValue ${VISIBILITY_JOINS} AND product."isFeatured" = true ORDER BY product."createdAt" DESC, product.id DESC LIMIT 12`,
      [],
    ],
  ];

  for (const [label, sql, params] of regressionQueries) {
    results.push(await explain(client, label, sql, params));
  }

  const menIds = await client.query(`
    SELECT category.id FROM categories category
    WHERE category."isActive" = true
      AND (category.id = (SELECT id FROM categories WHERE slug = 'men' LIMIT 1) OR category.path LIKE 'men/%')
  `);
  results.push(
    await explain(
      client,
      'D4-category descendants',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."categoryId" = ANY($1::uuid[])
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [menIds.rows.map((r) => r.id)],
    ),
  );

  results.push(
    await explain(
      client,
      'D4-search agbada',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND (product.name ILIKE '%agbada%' OR product."shortDescription" ILIKE '%agbada%' OR product.description ILIKE '%agbada%')
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
    ),
  );

  for (const r of results) {
    lines.push(`--- ${r.label} ---`);
    lines.push(JSON.stringify(r, null, 2));
    lines.push('');
  }

  const outPath = join(process.cwd(), 'hp84d-investigation-output.txt');
  writeFileSync(outPath, lines.join('\n'));
  console.log(lines.join('\n'));
  console.log(`\nWrote ${outPath}`);

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
