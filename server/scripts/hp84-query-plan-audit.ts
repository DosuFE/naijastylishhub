/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
/**
 * HP-8.4 / HP-8.4A read-only query-plan benchmark.
 * SELECT / EXPLAIN ANALYZE only — no mutations, no indexes.
 *
 * Uses BENCHMARK_DATABASE_URL when set, otherwise DATABASE_URL.
 */
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

import { config } from 'dotenv';
import { Client } from 'pg';

import type { BenchmarkAnchors } from './hp84/benchmark-config';
import { ProductGender } from '../src/common/enums/product.enum';

config();

const VISIBILITY_JOINS = `
  FROM products product
  INNER JOIN categories category
    ON category.id = product."categoryId" AND category."isActive" = true
  LEFT JOIN designers designer ON designer.id = product."designerId"
  WHERE product.status = 'active'
    AND (product."designerId" IS NULL OR designer.status = 'approved')
`;

async function explain(
  client: Client,
  label: string,
  sql: string,
  params: unknown[] = [],
): Promise<void> {
  console.log(`\n${'='.repeat(72)}\n${label}\n${'='.repeat(72)}`);
  const result = await client.query(
    `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT) ${sql}`,
    params,
  );
  for (const row of result.rows) {
    console.log(row['QUERY PLAN']);
  }
}

function loadAnchors(): BenchmarkAnchors | null {
  const anchorsPath = join(__dirname, 'hp84-benchmark-anchors.json');

  if (!existsSync(anchorsPath)) {
    return null;
  }

  return JSON.parse(readFileSync(anchorsPath, 'utf8')) as BenchmarkAnchors;
}

async function resolveDescendantCategoryIds(
  client: Client,
  slug: string,
): Promise<string[]> {
  const root = await client.query<{ id: string; path: string }>(
    `SELECT id, path FROM categories WHERE slug = $1 AND "isActive" = true LIMIT 1`,
    [slug],
  );

  const category = root.rows[0];

  if (!category?.path) {
    return [];
  }

  const descendants = await client.query<{ id: string }>(
    `
      SELECT category.id
      FROM categories category
      WHERE category."isActive" = true
        AND (category.id = $1 OR category.path LIKE $2)
    `,
    [category.id, `${category.path}/%`],
  );

  return descendants.rows.map((row) => row.id);
}

async function main(): Promise<void> {
  const connectionString =
    process.env.BENCHMARK_DATABASE_URL?.trim() ||
    process.env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error('Set BENCHMARK_DATABASE_URL or DATABASE_URL');
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  const anchors = loadAnchors();

  const version = await client.query<{ version: string }>(
    'SELECT version() AS version',
  );
  console.log('POSTGRESQL:', version.rows[0]?.version?.split('\n')[0]);
  console.log(
    'DATABASE:',
    connectionString === process.env.BENCHMARK_DATABASE_URL
      ? 'BENCHMARK_DATABASE_URL'
      : 'DATABASE_URL',
  );

  const trgm = await client.query<{ installed: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') AS installed`,
  );
  console.log('pg_trgm installed:', trgm.rows[0]?.installed);

  const exactCounts = await client.query<{ table_name: string; cnt: string }>(
    `SELECT 'categories' AS table_name, COUNT(*)::text AS cnt FROM categories
     UNION ALL SELECT 'brands', COUNT(*)::text FROM brands
     UNION ALL SELECT 'designers', COUNT(*)::text FROM designers
     UNION ALL SELECT 'products', COUNT(*)::text FROM products
     UNION ALL SELECT 'product_images', COUNT(*)::text FROM product_images
     UNION ALL SELECT 'product_variants', COUNT(*)::text FROM product_variants
     ORDER BY table_name`,
  );
  console.log('\nEXACT ROW COUNTS:');
  for (const row of exactCounts.rows) {
    console.log(`  ${row.table_name}: ${row.cnt}`);
  }

  if (anchors) {
    console.log('\nBENCHMARK ANCHORS:', JSON.stringify(anchors, null, 2));
  }

  const menSlug = anchors?.menCategory.slug ?? 'men';
  const leafCategoryId =
    anchors?.leafCategory.id ??
    (
      await client.query<{ id: string }>(
        `
          SELECT c.id
          FROM categories c
          JOIN products p ON p."categoryId" = c.id AND p.status = 'active'
          GROUP BY c.id
          ORDER BY COUNT(*) DESC
          LIMIT 1
        `,
      )
    ).rows[0]?.id;

  const topBrandId =
    anchors?.topBrand.id ??
    (
      await client.query<{ id: string }>(
        `
          SELECT b.id
          FROM brands b
          JOIN products p ON p."brandId" = b.id AND p.status = 'active'
          GROUP BY b.id
          ORDER BY COUNT(*) DESC
          LIMIT 1
        `,
      )
    ).rows[0]?.id;

  const topDesignerId =
    anchors?.topDesigner.id ??
    (
      await client.query<{ id: string }>(
        `
          SELECT d.id
          FROM designers d
          JOIN products p ON p."designerId" = d.id AND p.status = 'active'
          GROUP BY d.id
          ORDER BY COUNT(*) DESC
          LIMIT 1
        `,
      )
    ).rows[0]?.id;

  const menCategoryIds = await resolveDescendantCategoryIds(client, menSlug);
  const leafCategoryIds = leafCategoryId ? [leafCategoryId] : [];

  const searchCommon = anchors?.searchTerms.common ?? 'agbada';
  const searchModerate = anchors?.searchTerms.moderate ?? 'ankara';
  const searchRare = anchors?.searchTerms.rare ?? 'hp84-rare-brocade';

  await explain(
    client,
    '1. Unfiltered catalog (GET /products?limit=12 equivalent)',
    `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
    ORDER BY product."createdAt" DESC, product.id DESC
    LIMIT 12
    `,
  );

  if (menCategoryIds.length > 0) {
    await explain(
      client,
      `2. Category filter — department descendants (${menSlug}, ${menCategoryIds.length} ids)`,
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."categoryId" = ANY($1::uuid[])
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [menCategoryIds],
    );
  }

  if (leafCategoryIds.length > 0) {
    await explain(
      client,
      '3. Leaf category filter (highest product count leaf)',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."categoryId" = ANY($1::uuid[])
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [leafCategoryIds],
    );
  }

  if (topBrandId) {
    await explain(
      client,
      '4. Brand filter',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."brandId" = $1
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [topBrandId],
    );
  }

  if (topDesignerId) {
    await explain(
      client,
      '5. Designer filter',
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND product."designerId" = $1
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [topDesignerId],
    );
  }

  for (const [label, term] of [
    ['6a. Search — common term', searchCommon],
    ['6b. Search — moderate term', searchModerate],
    ['6c. Search — rare term', searchRare],
  ] as const) {
    await explain(
      client,
      label,
      `
      SELECT DISTINCT product.id, product."createdAt" AS sortValue
      ${VISIBILITY_JOINS}
        AND (
          product.name ILIKE $1
          OR product."shortDescription" ILIKE $1
          OR product.description ILIKE $1
        )
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
      `,
      [`%${term}%`],
    );
  }

  await explain(
    client,
    '7. Price range (COALESCE effective price)',
    `
    SELECT DISTINCT product.id, product."basePrice" AS sortValue
    ${VISIBILITY_JOINS}
      AND COALESCE(product."discountPrice", product."basePrice") >= 50000
      AND COALESCE(product."discountPrice", product."basePrice") <= 150000
    ORDER BY product."basePrice" DESC, product.id DESC
    LIMIT 12
    `,
  );

  await explain(
    client,
    '8. inStockOnly — (totalStock - reservedStock) > 0',
    `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
      AND (product."totalStock" - product."reservedStock") > 0
    ORDER BY product."createdAt" DESC, product.id DESC
    LIMIT 12
    `,
  );

  await explain(
    client,
    '9. Gender/style filters',
    `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
      AND product.gender = $1
      AND product.style = $2
    ORDER BY product."createdAt" DESC, product.id DESC
    LIMIT 12
    `,
    [ProductGender.MEN, 'agbada'],
  );

  await explain(
    client,
    '10. Sort by createdAt DESC',
    `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
    ORDER BY product."createdAt" DESC, product.id DESC
    LIMIT 12
    `,
  );

  await explain(
    client,
    '11. Sort by soldCount DESC',
    `
    SELECT DISTINCT product.id, product."soldCount" AS sortValue
    ${VISIBILITY_JOINS}
    ORDER BY product."soldCount" DESC, product.id DESC
    LIMIT 12
    `,
  );

  await explain(
    client,
    '12. Sort by ratingAverage DESC',
    `
    SELECT DISTINCT product.id, product."ratingAverage" AS sortValue
    ${VISIBILITY_JOINS}
    ORDER BY product."ratingAverage" DESC, product.id DESC
    LIMIT 12
    `,
  );

  await explain(
    client,
    '13. Featured products',
    `
    SELECT DISTINCT product.id, product."createdAt" AS sortValue
    ${VISIBILITY_JOINS}
      AND product."isFeatured" = true
    ORDER BY product."createdAt" DESC, product.id DESC
    LIMIT 12
    `,
  );

  const menPath =
    anchors?.menCategory.path ??
    (
      await client.query<{ path: string }>(
        `SELECT path FROM categories WHERE slug = $1 AND "isActive" = true LIMIT 1`,
        [menSlug],
      )
    ).rows[0]?.path;

  if (menPath) {
    await explain(
      client,
      `14. Category descendant lookup — path LIKE '${menPath}/%'`,
      `
      SELECT category.id
      FROM categories category
      WHERE category."isActive" = true
        AND (category.id = $1 OR category.path LIKE $2)
      `,
      [
        anchors?.menCategory.id ??
          (
            await client.query<{ id: string }>(
              `SELECT id FROM categories WHERE slug = $1 LIMIT 1`,
              [menSlug],
            )
          ).rows[0]?.id,
        `${menPath}/%`,
      ],
    );
  }

  const sampleIds = await client.query<{ id: string }>(
    `
      SELECT product.id
      ${VISIBILITY_JOINS}
      ORDER BY product."createdAt" DESC, product.id DESC
      LIMIT 12
    `,
  );
  const ids = sampleIds.rows.map((row) => row.id);

  if (ids.length > 0) {
    await explain(
      client,
      '15. Phase 2 reload + primary-image correlated subquery',
      `
      SELECT product.id
      FROM products product
      INNER JOIN categories category
        ON category.id = product."categoryId" AND category."isActive" = true
      LEFT JOIN brands brand ON brand.id = product."brandId"
      LEFT JOIN designers designer ON designer.id = product."designerId"
      LEFT JOIN product_images images ON images.id = (
        SELECT pi.id FROM product_images pi
        WHERE pi."productId" = product.id
        ORDER BY pi."isPrimary" DESC, pi.position ASC, pi.id ASC
        LIMIT 1
      )
      WHERE product.status = 'active'
        AND (product."designerId" IS NULL OR designer.status = 'approved')
        AND product.id = ANY($1::uuid[])
      `,
      [ids],
    );
  }

  await explain(
    client,
    '16. Designer directory search ILIKE',
    `
    SELECT designer.id
    FROM designers designer
    WHERE designer.status = 'approved'
      AND (
        designer."storeName" ILIKE '%fashion%'
        OR designer.city ILIKE '%fashion%'
        OR designer.state ILIKE '%fashion%'
        OR designer.bio ILIKE '%fashion%'
      )
    ORDER BY designer."storeName" ASC
    LIMIT 20
    `,
  );

  await client.end();
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});
