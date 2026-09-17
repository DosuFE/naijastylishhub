import { config } from 'dotenv';
import { Client } from 'pg';

config();

async function main(): Promise<void> {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  const catalogTables = [
    'categories',
    'brands',
    'products',
    'product_images',
    'product_variants',
    'designers',
  ];

  const tables = await client.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name = ANY($1::text[])
     ORDER BY table_name`,
    [catalogTables],
  );

  console.log('TABLES:', tables.rows.map((r) => r.table_name).join(', ') || '(none)');

  for (const table of tables.rows.map((r) => r.table_name)) {
    const cols = await client.query(
      `SELECT column_name, data_type, udt_name, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1
       ORDER BY ordinal_position`,
      [table],
    );
    console.log(`\n=== ${table} (${cols.rows.length} cols) ===`);
    for (const row of cols.rows) {
      console.log(
        `${row.column_name}\t${row.data_type}\t${row.udt_name}\tnullable=${row.is_nullable}`,
      );
    }
  }

  const enums = await client.query<{ typname: string }>(
    `SELECT DISTINCT t.typname
     FROM pg_type t
     JOIN pg_enum e ON t.oid = e.enumtypid
     WHERE t.typname LIKE '%product%'
        OR t.typname LIKE '%fashion%'
        OR t.typname LIKE '%currency%'
        OR t.typname LIKE '%categories%'
     ORDER BY 1`,
  );
  console.log('\nENUMS:', enums.rows.map((r) => r.typname).join(', ') || '(none)');

  const idx = await client.query<{ tablename: string; indexname: string }>(
    `SELECT tablename, indexname FROM pg_indexes
     WHERE schemaname = 'public'
       AND tablename = ANY($1::text[])
     ORDER BY tablename, indexname`,
    [catalogTables],
  );
  console.log(`\nINDEXES (${idx.rows.length}):`);
  for (const row of idx.rows) {
    console.log(`${row.tablename}: ${row.indexname}`);
  }

  const fks = await client.query(
    `SELECT tc.table_name, tc.constraint_name, kcu.column_name,
            ccu.table_name AS foreign_table, ccu.column_name AS foreign_column
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name
     JOIN information_schema.constraint_column_usage ccu
       ON ccu.constraint_name = tc.constraint_name
     WHERE tc.constraint_type = 'FOREIGN KEY'
       AND tc.table_schema = 'public'
       AND tc.table_name = ANY($1::text[])
     ORDER BY tc.table_name, tc.constraint_name`,
    [catalogTables],
  );
  console.log(`\nFOREIGN KEYS (${fks.rows.length}):`);
  for (const row of fks.rows) {
    console.log(
      `${row.table_name}.${row.column_name} -> ${row.foreign_table}.${row.foreign_column}`,
    );
  }

  await client.end();
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
