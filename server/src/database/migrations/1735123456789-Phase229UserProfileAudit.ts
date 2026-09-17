import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.9 — partial unique phone index and audit enum extensions.
 *
 * Enum type name follows TypeORM's default for audit_logs.action.
 * If your database was created with a different enum name, adjust the
 * ALTER TYPE statements accordingly before running this migration.
 */
export class Phase229UserProfileAudit1735123456789 implements MigrationInterface {
  name = 'Phase229UserProfileAudit1735123456789';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_users_phone_unique"
      ON "users" ("phone")
      WHERE "phone" IS NOT NULL AND "deletedAt" IS NULL
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'profile_updated'
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'password_changed'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_users_phone_unique"
    `);
  }
}
