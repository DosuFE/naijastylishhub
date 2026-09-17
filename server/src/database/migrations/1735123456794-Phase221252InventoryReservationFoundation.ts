import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.12.5.2 — idempotent inventory reservation schema.
 */
export class Phase221252InventoryReservationFoundation1735123456794 implements MigrationInterface {
  name = 'Phase221252InventoryReservationFoundation1735123456794';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.ensureInventoryReservationEnum(queryRunner);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "inventory_reservations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "variantId" uuid NOT NULL,
        "quantity" integer NOT NULL,
        "orderId" uuid NULL,
        "status" "inventory_reservations_status_enum" NOT NULL DEFAULT 'active',
        "expiresAt" TIMESTAMPTZ NULL,
        "releasedAt" TIMESTAMPTZ NULL,
        "committedAt" TIMESTAMPTZ NULL,
        CONSTRAINT "PK_inventory_reservations" PRIMARY KEY ("id"),
        CONSTRAINT "FK_inventory_reservations_variant"
          FOREIGN KEY ("variantId") REFERENCES "product_variants"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    const indexStatements = [
      `CREATE INDEX IF NOT EXISTS "idx_inventory_reservations_variant" ON "inventory_reservations" ("variantId")`,
      `CREATE INDEX IF NOT EXISTS "idx_inventory_reservations_status_expires" ON "inventory_reservations" ("status", "expiresAt")`,
      `CREATE INDEX IF NOT EXISTS "idx_inventory_reservations_order" ON "inventory_reservations" ("orderId") WHERE "orderId" IS NOT NULL`,
    ];

    for (const statement of indexStatements) {
      await queryRunner.query(statement);
    }
  }

  public async down(): Promise<void> {
    // Additive reconciliation — reservation records are not dropped automatically.
  }

  private async ensureInventoryReservationEnum(
    queryRunner: QueryRunner,
  ): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_reservations_status_enum') THEN
          CREATE TYPE "inventory_reservations_status_enum" AS ENUM (
            'active',
            'released',
            'committed',
            'expired'
          );
        END IF;
      END $$;
    `);

    const enumValues = ['active', 'released', 'committed', 'expired'];

    for (const value of enumValues) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_reservations_status_enum') THEN
            ALTER TYPE "inventory_reservations_status_enum" ADD VALUE IF NOT EXISTS '${value}';
          END IF;
        END $$;
      `);
    }
  }
}
