import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.10 — audit enum extensions for address management.
 *
 * The addresses table already exists in Neon (created via synchronize in dev).
 * This migration only extends the audit action enum.
 */
export class Phase2210AddressAudit1735123456790 implements MigrationInterface {
  name = 'Phase2210AddressAudit1735123456790';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'profile_updated'
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'password_changed'
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'address_created'
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'address_updated'
    `);

    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'address_deleted'
    `);
  }

  public async down(): Promise<void> {
    // PostgreSQL enum values cannot be removed safely.
  }
}
