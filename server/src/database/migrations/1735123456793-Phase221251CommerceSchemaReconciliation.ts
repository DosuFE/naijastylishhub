import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.12.5.1 — idempotent commerce schema reconciliation.
 *
 * Commerce tables were created on Neon via synchronize/seed:sync during development.
 * This migration aligns production deployments without dropping or recreating data.
 */
export class Phase221251CommerceSchemaReconciliation1735123456793 implements MigrationInterface {
  name = 'Phase221251CommerceSchemaReconciliation1735123456793';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.ensureCommerceEnums(queryRunner);
    await this.ensureCommerceIndexes(queryRunner);
  }

  public async down(): Promise<void> {
    // Reconciliation only — indexes and enum values are not removed.
  }

  private async ensureCommerceEnums(queryRunner: QueryRunner): Promise<void> {
    const enumValues: Array<{ type: string; value: string }> = [
      { type: 'orders_status_enum', value: 'pending' },
      { type: 'orders_status_enum', value: 'paid' },
      { type: 'orders_status_enum', value: 'processing' },
      { type: 'orders_status_enum', value: 'shipped' },
      { type: 'orders_status_enum', value: 'delivered' },
      { type: 'orders_status_enum', value: 'cancelled' },
      { type: 'orders_status_enum', value: 'refunded' },
      { type: 'order_status_history_fromstatus_enum', value: 'pending' },
      { type: 'order_status_history_fromstatus_enum', value: 'paid' },
      { type: 'order_status_history_fromstatus_enum', value: 'processing' },
      { type: 'order_status_history_fromstatus_enum', value: 'shipped' },
      { type: 'order_status_history_fromstatus_enum', value: 'delivered' },
      { type: 'order_status_history_fromstatus_enum', value: 'cancelled' },
      { type: 'order_status_history_fromstatus_enum', value: 'refunded' },
      { type: 'order_status_history_tostatus_enum', value: 'pending' },
      { type: 'order_status_history_tostatus_enum', value: 'paid' },
      { type: 'order_status_history_tostatus_enum', value: 'processing' },
      { type: 'order_status_history_tostatus_enum', value: 'shipped' },
      { type: 'order_status_history_tostatus_enum', value: 'delivered' },
      { type: 'order_status_history_tostatus_enum', value: 'cancelled' },
      { type: 'order_status_history_tostatus_enum', value: 'refunded' },
      { type: 'orders_fulfilmentmethod_enum', value: 'delivery' },
      { type: 'orders_fulfilmentmethod_enum', value: 'pickup' },
      { type: 'orders_currency_enum', value: 'NGN' },
      { type: 'orders_currency_enum', value: 'USD' },
      { type: 'orders_currency_enum', value: 'GBP' },
      { type: 'payments_provider_enum', value: 'paystack' },
      { type: 'payments_provider_enum', value: 'flutterwave' },
      { type: 'payments_provider_enum', value: 'bank_transfer' },
      { type: 'payments_status_enum', value: 'pending' },
      { type: 'payments_status_enum', value: 'successful' },
      { type: 'payments_status_enum', value: 'failed' },
      { type: 'payments_status_enum', value: 'abandoned' },
      { type: 'payments_status_enum', value: 'refunded' },
      { type: 'payments_status_enum', value: 'partially_refunded' },
      { type: 'payments_currency_enum', value: 'NGN' },
      { type: 'payments_currency_enum', value: 'USD' },
      { type: 'payments_currency_enum', value: 'GBP' },
      { type: 'carts_currency_enum', value: 'NGN' },
      { type: 'carts_currency_enum', value: 'USD' },
      { type: 'carts_currency_enum', value: 'GBP' },
      { type: 'addresses_type_enum', value: 'shipping' },
      { type: 'addresses_type_enum', value: 'billing' },
    ];

    for (const { type, value } of enumValues) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF EXISTS (SELECT 1 FROM pg_type WHERE typname = '${type}') THEN
            ALTER TYPE "${type}" ADD VALUE IF NOT EXISTS '${value}';
          END IF;
        END $$;
      `);
    }
  }

  private async ensureCommerceIndexes(queryRunner: QueryRunner): Promise<void> {
    const statements = [
      // carts
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_carts_user" ON "carts" ("userId") WHERE "userId" IS NOT NULL`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_carts_session" ON "carts" ("sessionId") WHERE "sessionId" IS NOT NULL`,
      `CREATE INDEX IF NOT EXISTS "idx_carts_expires" ON "carts" ("expiresAt") WHERE "expiresAt" IS NOT NULL`,

      // cart_items
      `CREATE INDEX IF NOT EXISTS "idx_cart_items_cart" ON "cart_items" ("cartId")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_cart_items_unique" ON "cart_items" ("cartId", "productId", "variantId")`,

      // wishlist_items
      `CREATE INDEX IF NOT EXISTS "idx_wishlist_user" ON "wishlist_items" ("userId", "createdAt")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_wishlist_unique" ON "wishlist_items" ("userId", "productId")`,

      // orders
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_orders_number" ON "orders" ("orderNumber")`,
      `CREATE INDEX IF NOT EXISTS "idx_orders_user" ON "orders" ("userId", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "idx_orders_status" ON "orders" ("status")`,
      `CREATE INDEX IF NOT EXISTS "idx_orders_status_created" ON "orders" ("status", "createdAt")`,

      // order_items
      `CREATE INDEX IF NOT EXISTS "idx_order_items_order" ON "order_items" ("orderId")`,
      `CREATE INDEX IF NOT EXISTS "idx_order_items_product" ON "order_items" ("productId")`,
      `CREATE INDEX IF NOT EXISTS "idx_order_items_designer" ON "order_items" ("designerId")`,

      // order_status_history
      `CREATE INDEX IF NOT EXISTS "idx_order_history_order" ON "order_status_history" ("orderId", "createdAt")`,

      // payments
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_payments_reference" ON "payments" ("reference")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_payments_provider_reference" ON "payments" ("providerReference") WHERE "providerReference" IS NOT NULL`,
      `CREATE INDEX IF NOT EXISTS "idx_payments_order" ON "payments" ("orderId")`,
      `CREATE INDEX IF NOT EXISTS "idx_payments_user" ON "payments" ("userId", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "idx_payments_status" ON "payments" ("status")`,

      // addresses (checkout dependency)
      `CREATE INDEX IF NOT EXISTS "idx_addresses_user" ON "addresses" ("userId")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_addresses_default" ON "addresses" ("userId", "type") WHERE "isDefault" = true AND "deletedAt" IS NULL`,
    ];

    for (const statement of statements) {
      await queryRunner.query(statement);
    }
  }
}
