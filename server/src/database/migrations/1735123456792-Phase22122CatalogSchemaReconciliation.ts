import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Phase 2.2.12.2 — idempotent catalog schema reconciliation.
 *
 * Catalog tables were created on Neon via synchronize/seed:sync during development.
 * This migration aligns production deployments without dropping or recreating data.
 */
export class Phase22122CatalogSchemaReconciliation1735123456792 implements MigrationInterface {
  name = 'Phase22122CatalogSchemaReconciliation1735123456792';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.ensureCatalogEnums(queryRunner);
    await this.ensureCatalogIndexes(queryRunner);
  }

  public async down(): Promise<void> {
    // Reconciliation only — indexes and enum values are not removed.
  }

  private async ensureCatalogEnums(queryRunner: QueryRunner): Promise<void> {
    const enumValues: Array<{ type: string; value: string }> = [
      { type: 'products_status_enum', value: 'draft' },
      { type: 'products_status_enum', value: 'active' },
      { type: 'products_status_enum', value: 'out_of_stock' },
      { type: 'products_status_enum', value: 'archived' },
      { type: 'products_gender_enum', value: 'men' },
      { type: 'products_gender_enum', value: 'women' },
      { type: 'products_gender_enum', value: 'unisex' },
      { type: 'products_gender_enum', value: 'boys' },
      { type: 'products_gender_enum', value: 'girls' },
      { type: 'categories_gender_enum', value: 'men' },
      { type: 'categories_gender_enum', value: 'women' },
      { type: 'categories_gender_enum', value: 'unisex' },
      { type: 'categories_gender_enum', value: 'boys' },
      { type: 'categories_gender_enum', value: 'girls' },
      { type: 'products_fulfilmenttype_enum', value: 'ready_to_wear' },
      { type: 'products_fulfilmenttype_enum', value: 'made_to_order' },
      { type: 'products_fulfilmenttype_enum', value: 'custom_design' },
      { type: 'products_currency_enum', value: 'NGN' },
      { type: 'products_currency_enum', value: 'USD' },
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

    const fashionStyles = [
      'agbada',
      'kaftan',
      'senator',
      'dashiki',
      'isiagu',
      'iro_and_buba',
      'boubou',
      'aso_oke',
      'skirt_and_blouse',
      'gele',
      'ankara',
      'lace',
      'adire',
      'guinea_brocade',
      'suit',
      'shirt',
      'trousers',
      'gown',
      'dress',
      'tshirt',
      'jeans',
      'activewear',
      'abaya',
      'hijab',
      'shoes',
      'bag',
      'cap',
      'jewelry',
      'accessory',
      'fabric',
    ];

    for (const value of fashionStyles) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'products_style_enum') THEN
            ALTER TYPE "products_style_enum" ADD VALUE IF NOT EXISTS '${value}';
          END IF;
        END $$;
      `);
    }
  }

  private async ensureCatalogIndexes(queryRunner: QueryRunner): Promise<void> {
    const statements = [
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_categories_slug" ON "categories" ("slug")`,
      `CREATE INDEX IF NOT EXISTS "idx_categories_parent" ON "categories" ("parentId")`,
      `CREATE INDEX IF NOT EXISTS "idx_categories_active" ON "categories" ("isActive")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_brands_slug" ON "brands" ("slug")`,
      `CREATE INDEX IF NOT EXISTS "idx_brands_active" ON "brands" ("isActive")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_products_slug" ON "products" ("slug")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_category" ON "products" ("categoryId")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_brand" ON "products" ("brandId")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_designer" ON "products" ("designerId")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_seller" ON "products" ("sellerId", "status")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_status" ON "products" ("status")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_status_category" ON "products" ("status", "categoryId", "createdAt")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_status_featured" ON "products" ("status", "isFeatured")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_status_gender_style" ON "products" ("status", "gender", "style")`,
      `CREATE INDEX IF NOT EXISTS "idx_products_price" ON "products" ("basePrice")`,
      `CREATE INDEX IF NOT EXISTS "idx_product_images_product" ON "product_images" ("productId", "position")`,
      `CREATE INDEX IF NOT EXISTS "idx_variants_product" ON "product_variants" ("productId")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_variants_combination" ON "product_variants" ("productId", "size", "color")`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_variants_sku" ON "product_variants" ("sku") WHERE "sku" IS NOT NULL`,
    ];

    for (const statement of statements) {
      await queryRunner.query(statement);
    }
  }
}
