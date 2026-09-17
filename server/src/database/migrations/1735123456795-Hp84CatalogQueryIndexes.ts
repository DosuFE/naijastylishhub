import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * HP-8.4C / HP-8.4E — Production-promoted catalog query indexes.
 *
 * Promotes (per HP-8.4D evidence):
 * - pg_trgm extension
 * - idx_products_active_created_at_id (partial active catalog ordering)
 * - idx_products_name_trgm / short_description / description (search COUNT paths)
 *
 * Effective-price indexing is explicitly deferred (HP-8.4D).
 *
 * Requires pg_trgm on target databases. Idempotent via IF NOT EXISTS.
 */
export class Hp84CatalogQueryIndexes1735123456795 implements MigrationInterface {
  name = 'Hp84CatalogQueryIndexes1735123456795';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    const indexStatements = [
      `CREATE INDEX IF NOT EXISTS "idx_products_active_created_at_id" ON "products" ("createdAt" DESC, "id" DESC) WHERE "status" = 'active'::products_status_enum`,
      `CREATE INDEX IF NOT EXISTS "idx_products_name_trgm" ON "products" USING gin ("name" gin_trgm_ops)`,
      `CREATE INDEX IF NOT EXISTS "idx_products_short_description_trgm" ON "products" USING gin ("shortDescription" gin_trgm_ops)`,
      `CREATE INDEX IF NOT EXISTS "idx_products_description_trgm" ON "products" USING gin ("description" gin_trgm_ops)`,
    ];

    for (const statement of indexStatements) {
      await queryRunner.query(statement);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const dropStatements = [
      `DROP INDEX IF EXISTS "idx_products_description_trgm"`,
      `DROP INDEX IF EXISTS "idx_products_short_description_trgm"`,
      `DROP INDEX IF EXISTS "idx_products_name_trgm"`,
      `DROP INDEX IF EXISTS "idx_products_active_created_at_id"`,
    ];

    for (const statement of dropStatements) {
      await queryRunner.query(statement);
    }

    // Owned by this migration; no other migrations require pg_trgm today.
    await queryRunner.query(`DROP EXTENSION IF EXISTS pg_trgm`);
  }
}
