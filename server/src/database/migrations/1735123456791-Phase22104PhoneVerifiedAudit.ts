import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.10.4 — audit enum extension for phone verification.
 */
export class Phase22104PhoneVerifiedAudit1735123456791 implements MigrationInterface {
  name = 'Phase22104PhoneVerifiedAudit1735123456791';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "audit_logs_action_enum" ADD VALUE IF NOT EXISTS 'phone_verified'
    `);
  }

  public async down(): Promise<void> {
    // PostgreSQL enum values cannot be removed safely.
  }
}
