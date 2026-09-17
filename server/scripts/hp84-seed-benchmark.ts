/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unnecessary-type-assertion */
/**
 * HP-8.4A — Isolated benchmark dataset generator.
 *
 * Requires BENCHMARK_DATABASE_URL pointing at a disposable database (Neon branch, etc.).
 * Never targets DATABASE_URL unless --force is passed explicitly.
 *
 * Usage:
 *   BENCHMARK_DATABASE_URL=... npm run benchmark:seed:sync -- --reset
 *   BENCHMARK_DATABASE_URL=... npm run benchmark:seed -- --reset
 */
import { writeFileSync } from 'fs';
import { join } from 'path';

import { config } from 'dotenv';
import { Client } from 'pg';
import { DataSource } from 'typeorm';

import { AuthProvider } from '../src/common/enums/auth-provider.enum';
import {
  DesignerStatus,
  DesignerVerificationLevel,
} from '../src/common/enums/designer.enum';
import { Role } from '../src/common/enums/role.enum';
import {
  FashionStyle,
  ProductFulfilmentType,
  ProductGender,
  ProductStatus,
} from '../src/common/enums/product.enum';
import { Currency } from '../src/common/enums/payment.enum';
import { UserGender } from '../src/common/enums/user.enum';
import { ENTITIES } from '../src/database/entities';
import {
  BENCHMARK_CONFIG,
  type BenchmarkAnchors,
} from './hp84/benchmark-config';
import {
  assertBenchmarkTargetLooksSafe,
  resolveBenchmarkDatabaseUrl,
} from './hp84/benchmark-guard';
import {
  createRng,
  deterministicUuid,
  HP84_BENCHMARK_SEED,
  slugify,
} from './hp84/deterministic-rng';

config();

const NOW = new Date('2026-01-01T00:00:00.000Z');
const GENDERS = Object.values(ProductGender);
const STYLES = Object.values(FashionStyle);
const STATUSES = Object.keys(
  BENCHMARK_CONFIG.STATUS_WEIGHTS,
) as (keyof typeof BENCHMARK_CONFIG.STATUS_WEIGHTS)[];

type CategoryRow = {
  id: string;
  slug: string;
  path: string;
  isMenSubtree: boolean;
};

type IdSlug = { id: string; slug: string };

type DesignerRecord = { id: string; slug: string; userId: string };

function log(message: string): void {
  console.log(`[hp84-seed] ${message}`);
}

function pgArray(values: string[]): string {
  if (!values.length) {
    return '{}';
  }

  return `{${values.map((value) => `"${value.replace(/"/g, '\\"')}"`).join(',')}}`;
}

async function synchronizeSchema(connectionString: string): Promise<void> {
  log('Synchronizing schema on benchmark database (entities only)...');

  const dataSource = new DataSource({
    type: 'postgres',
    url: connectionString,
    ssl: { rejectUnauthorized: false },
    entities: ENTITIES,
    synchronize: true,
  });

  await dataSource.initialize();
  await dataSource.destroy();
}

async function resetBenchmarkTables(client: Client): Promise<void> {
  log('Truncating benchmark catalog tables...');

  await client.query(`
    TRUNCATE TABLE
      product_images,
      product_variants,
      products,
      designers,
      brands,
      categories
    RESTART IDENTITY CASCADE
  `);

  await client.query(`
    DELETE FROM users
    WHERE email LIKE 'hp84-benchmark-%@example.com'
  `);
}

function buildCategoryTree(rng: ReturnType<typeof createRng>): CategoryRow[] {
  const rows: CategoryRow[] = [];
  let index = 0;

  const roots = [
    { slug: 'men', name: 'Men', gender: ProductGender.MEN, childBudget: 400 },
    { slug: 'women', name: 'Women', gender: ProductGender.WOMEN, childBudget: 200 },
    { slug: 'kids', name: 'Kids', gender: ProductGender.UNISEX, childBudget: 100 },
    { slug: 'accessories', name: 'Accessories', gender: ProductGender.UNISEX, childBudget: 50 },
    { slug: 'fabrics', name: 'Fabrics', gender: ProductGender.UNISEX, childBudget: 45 },
  ];

  for (const [rootPosition, root] of roots.entries()) {
    const rootId = deterministicUuid('hp84-category', index++);
    rows.push({
      id: rootId,
      slug: root.slug,
      path: root.slug,
      isMenSubtree: root.slug === 'men',
    });

    const level1Count = Math.max(3, Math.floor(root.childBudget / 20));

    for (let level1 = 0; level1 < level1Count; level1 += 1) {
      const level1Slug = `${root.slug}-dept-${level1}`;
      const level1Path = `${root.slug}/${level1Slug}`;
      const level1Id = deterministicUuid('hp84-category', index++);
      rows.push({
        id: level1Id,
        slug: level1Slug,
        path: level1Path,
        isMenSubtree: root.slug === 'men',
      });

      const leavesForBranch = Math.max(
        1,
        Math.floor((root.childBudget - level1Count) / level1Count),
      );

      for (let leaf = 0; leaf < leavesForBranch; leaf += 1) {
        if (rows.length >= BENCHMARK_CONFIG.CATEGORY_COUNT) {
          return rows;
        }

        const leafSlug = `${level1Slug}-leaf-${leaf}`;
        rows.push({
          id: deterministicUuid('hp84-category', index++),
          slug: leafSlug,
          path: `${level1Path}/${leafSlug}`,
          isMenSubtree: root.slug === 'men',
        });
      }
    }
  }

  while (rows.length < BENCHMARK_CONFIG.CATEGORY_COUNT) {
    const anchor = rng.pick(rows.filter((row) => row.path.includes('/')));
    const slug = `${anchor.slug}-x-${rows.length}`;
    rows.push({
      id: deterministicUuid('hp84-category', index++),
      slug,
      path: `${anchor.path}/${slug}`,
      isMenSubtree: anchor.isMenSubtree,
    });
  }

  return rows.slice(0, BENCHMARK_CONFIG.CATEGORY_COUNT);
}

async function insertCategories(
  client: Client,
  categories: CategoryRow[],
): Promise<void> {
  log(`Inserting ${categories.length} categories...`);

  for (let offset = 0; offset < categories.length; offset += 200) {
    const batch = categories.slice(offset, offset + 200);
    const values: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    for (const [batchIndex, category] of batch.entries()) {
      const absoluteIndex = offset + batchIndex;
      const parentPath = category.path.includes('/')
        ? category.path.slice(0, category.path.lastIndexOf('/'))
        : '';
      const parent = parentPath
        ? categories.find((row) => row.path === parentPath)
        : null;
      const depth = category.path.split('/').length - 1;
      const gender =
        category.isMenSubtree || category.slug === 'men'
          ? ProductGender.MEN
          : category.slug.startsWith('women')
            ? ProductGender.WOMEN
            : ProductGender.UNISEX;

      values.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`,
      );

      params.push(
        category.id,
        category.slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        category.slug,
        `HP84 category ${category.slug}`,
        null,
        null,
        null,
        null,
        null,
        parent?.id ?? null,
        depth,
        category.path,
        gender,
        absoluteIndex,
        true,
        NOW,
        NOW,
      );
    }

    await client.query(
      `
        INSERT INTO categories (
          id, name, slug, description, "culturalMeaning", "originRegion",
          occasions, "imageUrl", "iconName", "parentId", depth, path, gender,
          position, "isActive", "createdAt", "updatedAt"
        ) VALUES ${values.join(', ')}
      `,
      params,
    );
  }
}

async function insertBrands(client: Client): Promise<IdSlug[]> {
  log(`Inserting ${BENCHMARK_CONFIG.BRAND_COUNT} brands...`);
  const brands: IdSlug[] = [];

  for (let index = 0; index < BENCHMARK_CONFIG.BRAND_COUNT; index += 1) {
    brands.push({
      id: deterministicUuid('hp84-brand', index),
      slug: `hp84-brand-${index}`,
    });
  }

  for (let offset = 0; offset < brands.length; offset += 200) {
    const batch = brands.slice(offset, offset + 200);
    const values: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    for (const [batchIndex, brand] of batch.entries()) {
      values.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`,
      );
      params.push(
        brand.id,
        `HP84 Brand ${brand.slug}`,
        brand.slug,
        'Benchmark brand',
        null,
        null,
        null,
        'Nigeria',
        indexIsActive(offset + batchIndex),
        false,
        NOW,
        NOW,
      );
    }

    await client.query(
      `
        INSERT INTO brands (
          id, name, slug, description, "logoUrl", "bannerUrl", "websiteUrl",
          "countryOfOrigin", "isActive", "isFeatured", "createdAt", "updatedAt"
        ) VALUES ${values.join(', ')}
      `,
      params,
    );
  }

  return brands;
}

function indexIsActive(index: number): boolean {
  return index % 10 !== 0;
}

async function insertUsersAndDesigners(
  client: Client,
  rng: ReturnType<typeof createRng>,
): Promise<{ designers: DesignerRecord[]; approvedDesigners: DesignerRecord[] }> {
  log(`Inserting ${BENCHMARK_CONFIG.DESIGNER_COUNT} users + designers...`);

  const designers: DesignerRecord[] = [];
  const approvedDesigners: DesignerRecord[] = [];
  const approvedCutoff = Math.floor(
    BENCHMARK_CONFIG.DESIGNER_COUNT * BENCHMARK_CONFIG.APPROVED_DESIGNER_RATIO,
  );

  for (let index = 0; index < BENCHMARK_CONFIG.DESIGNER_COUNT; index += 1) {
    const userId = deterministicUuid('hp84-user', index);
    const designerId = deterministicUuid('hp84-designer', index);
    const slug = `hp84-designer-${index}`;
    const status =
      index < approvedCutoff
        ? DesignerStatus.APPROVED
        : rng.pick([
            DesignerStatus.PENDING,
            DesignerStatus.SUSPENDED,
            DesignerStatus.REJECTED,
          ]);

    await client.query(
      `
        INSERT INTO users (
          id, "firstName", "lastName", email, phone, "passwordHash", role,
          provider, "providerId", "avatarUrl", gender, "dateOfBirth",
          "isEmailVerified", "isPhoneVerified", "isActive", "isBlocked",
          "blockedReason", "acceptsMarketingEmails", "lastLoginAt",
          "tokensInvalidBefore", "passwordChangedAt", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23
        )
      `,
      [
        userId,
        'HP84',
        `Designer${index}`,
        `hp84-benchmark-${index}@example.com`,
        `+234800${String(index).padStart(7, '0')}`,
        null,
        Role.DESIGNER,
        AuthProvider.LOCAL,
        null,
        null,
        UserGender.UNDISCLOSED,
        null,
        true,
        true,
        true,
        false,
        null,
        false,
        null,
        null,
        null,
        NOW,
        NOW,
      ],
    );

    const cities = ['Lagos', 'Abuja', 'Ibadan', 'Kano', 'Port Harcourt'];
    const states = ['Lagos', 'FCT', 'Oyo', 'Kano', 'Rivers'];
    const city = rng.pick(cities);
    const state = rng.pick(states);
    const storeName = `HP84 Fashion ${index}`;

    await client.query(
      `
        INSERT INTO designers (
          id, "userId", "storeName", slug, bio, "logoUrl", "bannerUrl", status,
          "verificationLevel", city, state, "contactPhone", "whatsappNumber",
          "instagramHandle", "commissionRate", "totalEarnings", "pendingPayout",
          "ratingAverage", "ratingCount", "totalOrders", "productCount",
          "averageLeadTimeDays", "isAcceptingOrders", "approvedAt",
          "rejectionReason", "activeSubscriptionId", "spaceExpiresAt",
          "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
          $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29
        )
      `,
      [
        designerId,
        userId,
        storeName,
        slug,
        `Benchmark designer bio featuring fashion and ${city} tailoring traditions.`,
        null,
        null,
        status,
        DesignerVerificationLevel.UNVERIFIED,
        city,
        state,
        null,
        null,
        null,
        '10.00',
        0,
        0,
        '0.00',
        0,
        0,
        0,
        7,
        true,
        status === DesignerStatus.APPROVED ? NOW : null,
        null,
        null,
        null,
        NOW,
        NOW,
      ],
    );

    const record: DesignerRecord = { id: designerId, slug, userId };
    designers.push(record);

    if (status === DesignerStatus.APPROVED) {
      approvedDesigners.push(record);
    }
  }

  return { designers, approvedDesigners };
}

function pickStatus(rng: ReturnType<typeof createRng>): ProductStatus {
  const status = rng.weightedPick(
    STATUSES,
    STATUSES.map((key) => BENCHMARK_CONFIG.STATUS_WEIGHTS[key]),
  );

  return status as ProductStatus;
}

function buildSearchCopy(
  index: number,
  rng: ReturnType<typeof createRng>,
): { name: string; shortDescription: string; description: string } {
  const styleWord = rng.pick(['Agbada', 'Ankara', 'Lace', 'Senator', 'Kaftan']);
  const roll = rng.next();
  const common = BENCHMARK_CONFIG.SEARCH_TERMS.common;
  const moderate = BENCHMARK_CONFIG.SEARCH_TERMS.moderate;
  const rare = BENCHMARK_CONFIG.SEARCH_TERMS.rare;

  if (roll < 0.3) {
    return {
      name: `Premium ${common} ${styleWord} ${index}`,
      shortDescription: `Hand-finished ${styleWord.toLowerCase()} for special occasions.`,
      description: `Benchmark listing featuring classic Nigerian tailoring.`,
    };
  }

  if (roll < 0.4) {
    return {
      name: `${styleWord} Collection ${index}`,
      shortDescription: `Vibrant ${moderate} print with modern fit.`,
      description: `Description mentions ${moderate} fabric and premium finishing.`,
    };
  }

  if (roll < 0.41) {
    return {
      name: `${styleWord} Limited ${index}`,
      shortDescription: `Exclusive ${rare} weave.`,
      description: `Rare benchmark copy containing ${rare} for selective search tests.`,
    };
  }

  return {
    name: `${styleWord} HP84-${index}`,
    shortDescription: `Benchmark short description ${index}.`,
    description: `Benchmark long description for product ${index}.`,
  };
}

async function insertProducts(
  client: Client,
  rng: ReturnType<typeof createRng>,
  categories: CategoryRow[],
  brands: IdSlug[],
  approvedDesigners: DesignerRecord[],
): Promise<{
  productIds: string[];
  categoryProductCounts: Map<string, number>;
  brandProductCounts: Map<string, number>;
  designerProductCounts: Map<string, number>;
}> {
  log(`Inserting ${BENCHMARK_CONFIG.PRODUCT_COUNT} products...`);

  const menCategories = categories.filter((row) => row.isMenSubtree);
  const productIds: string[] = [];
  const categoryProductCounts = new Map<string, number>();
  const brandProductCounts = new Map<string, number>();
  const designerProductCounts = new Map<string, number>();

  for (
    let offset = 0;
    offset < BENCHMARK_CONFIG.PRODUCT_COUNT;
    offset += BENCHMARK_CONFIG.PRODUCT_BATCH_SIZE
  ) {
    const batchSize = Math.min(
      BENCHMARK_CONFIG.PRODUCT_BATCH_SIZE,
      BENCHMARK_CONFIG.PRODUCT_COUNT - offset,
    );
    const values: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    for (let index = 0; index < batchSize; index += 1) {
      const absoluteIndex = offset + index;
      const id = deterministicUuid('hp84-product', absoluteIndex);
      productIds.push(id);

      const status = pickStatus(rng);
      const inMenSubtree = rng.next() < BENCHMARK_CONFIG.MEN_SUBTREE_PRODUCT_RATIO;
      const category = inMenSubtree
        ? rng.pick(menCategories)
        : rng.pick(categories);
      categoryProductCounts.set(
        category.id,
        (categoryProductCounts.get(category.id) ?? 0) + 1,
      );

      const brand =
        rng.next() < BENCHMARK_CONFIG.BRAND_ASSIGNMENT_RATIO
          ? rng.pick(brands)
          : null;
      if (brand) {
        brandProductCounts.set(
          brand.id,
          (brandProductCounts.get(brand.id) ?? 0) + 1,
        );
      }

      const designer =
        rng.next() < BENCHMARK_CONFIG.DESIGNER_ASSIGNMENT_RATIO
          ? rng.pick(approvedDesigners)
          : null;
      if (designer) {
        designerProductCounts.set(
          designer.id,
          (designerProductCounts.get(designer.id) ?? 0) + 1,
        );
      }

      const copy = buildSearchCopy(absoluteIndex, rng);
      const basePrice = rng.int(5_000, 500_000);
      const hasDiscount = rng.next() < 0.35;
      const discountPrice = hasDiscount
        ? Math.max(1_000, basePrice - rng.int(500, 50_000))
        : null;
      const totalStock = rng.int(0, 120);
      const reservedStock = Math.min(totalStock, rng.int(0, 30));
      const soldCount = rng.int(0, 5_000);
      const ratingAverage = (rng.int(30, 50) / 10).toFixed(2);
      const isFeatured =
        status === ProductStatus.ACTIVE &&
        rng.next() < BENCHMARK_CONFIG.FEATURED_ACTIVE_RATIO;
      const createdAt = new Date(
        NOW.getTime() - rng.int(0, 730) * 24 * 60 * 60 * 1000,
      );
      const sizes = [rng.pick(['S', 'M', 'L', 'XL', 'ONE_SIZE'])];
      const colors = [rng.pick(['Navy', 'Gold', 'White', 'Black', 'Ankara-Mix'])];

      values.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`,
      );

      params.push(
        id,
        copy.name,
        `hp84-product-${absoluteIndex}`,
        `HP84-SKU-${absoluteIndex}`,
        copy.shortDescription,
        copy.description,
        basePrice,
        discountPrice,
        Currency.NGN,
        status,
        rng.pick(GENDERS),
        rng.pick(STYLES),
        ProductFulfilmentType.READY_TO_WEAR,
        category.id,
        brand?.id ?? null,
        designer?.id ?? null,
        designer?.userId ?? null,
        0,
        rng.pick(['Lagos', 'Abuja', 'Ibadan', null]),
        rng.int(0, 500),
        null,
        null,
        pgArray(sizes),
        pgArray(colors),
        '{}',
        totalStock,
        reservedStock,
        5,
        null,
        isFeatured,
        false,
        false,
        0,
        ratingAverage,
        rng.int(0, 500),
        rng.int(0, 50_000),
        soldCount,
        null,
        null,
        status === ProductStatus.ACTIVE ? createdAt : null,
        createdAt,
        NOW,
        null,
      );
    }

    await client.query(
      `
        INSERT INTO products (
          id, name, slug, sku, "shortDescription", description, "basePrice",
          "discountPrice", currency, status, gender, style, "fulfilmentType",
          "categoryId", "brandId", "designerId", "sellerId", "deliveryFee",
          "locationState", "watcherCount", material, "careInstructions",
          "availableSizes", "availableColors", tags, "totalStock", "reservedStock",
          "lowStockThreshold", "weightGrams", "isFeatured", "isCustomizable",
          "requiresMeasurements", "productionDays", "ratingAverage", "ratingCount",
          "viewCount", "soldCount", "metaTitle", "metaDescription", "publishedAt",
          "createdAt", "updatedAt", "deletedAt"
        ) VALUES ${values.join(', ')}
      `,
      params,
    );

    log(`  products ${offset + batchSize}/${BENCHMARK_CONFIG.PRODUCT_COUNT}`);
  }

  return {
    productIds,
    categoryProductCounts,
    brandProductCounts,
    designerProductCounts,
  };
}

async function insertVariants(
  client: Client,
  rng: ReturnType<typeof createRng>,
  productIds: string[],
): Promise<number> {
  log('Inserting product variants...');
  let variantIndex = 0;
  let inserted = 0;
  let batchValues: string[] = [];
  let batchParams: unknown[] = [];
  let paramIndex = 1;

  const flush = async (): Promise<void> => {
    if (!batchValues.length) {
      return;
    }

    await client.query(
      `
        INSERT INTO product_variants (
          id, "productId", sku, size, color, "colorHex", price, stock,
          "reservedStock", "lowStockThreshold", "imageUrl", "weightGrams",
          "isActive", "createdAt", "updatedAt"
        ) VALUES ${batchValues.join(', ')}
      `,
      batchParams,
    );

    inserted += batchValues.length;
    batchValues = [];
    batchParams = [];
    paramIndex = 1;
  };

  for (const [productOffset, productId] of productIds.entries()) {
    const variantCount = rng.int(
      BENCHMARK_CONFIG.VARIANTS_PER_PRODUCT.min,
      BENCHMARK_CONFIG.VARIANTS_PER_PRODUCT.max,
    );
    const colors = ['Navy', 'Gold', 'White', 'Black', 'Emerald'];

    for (let variant = 0; variant < variantCount; variant += 1) {
      const size = rng.pick(['S', 'M', 'L', 'XL', 'ONE_SIZE']);
      const color = colors[variant % colors.length]!;

      batchValues.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`,
      );
      batchParams.push(
        deterministicUuid('hp84-variant', variantIndex++),
        productId,
        `HP84-V-${productOffset}-${variant}`,
        size,
        color,
        null,
        null,
        rng.int(0, 40),
        rng.int(0, 5),
        5,
        null,
        null,
        true,
        NOW,
        NOW,
      );

      if (batchValues.length >= BENCHMARK_CONFIG.VARIANT_BATCH_SIZE) {
        await flush();
        log(`  variants ${inserted}`);
      }
    }
  }

  await flush();
  log(`  variants complete: ${inserted}`);
  return inserted;
}

async function insertImages(
  client: Client,
  rng: ReturnType<typeof createRng>,
  productIds: string[],
): Promise<number> {
  log('Inserting product images...');
  let imageIndex = 0;
  let inserted = 0;
  let batchValues: string[] = [];
  let batchParams: unknown[] = [];
  let paramIndex = 1;

  const flush = async (): Promise<void> => {
    if (!batchValues.length) {
      return;
    }

    await client.query(
      `
        INSERT INTO product_images (
          id, "productId", url, "publicId", "altText", position, "isPrimary",
          width, height, "blurDataUrl", "createdAt", "updatedAt"
        ) VALUES ${batchValues.join(', ')}
      `,
      batchParams,
    );

    inserted += batchValues.length;
    batchValues = [];
    batchParams = [];
    paramIndex = 1;
  };

  for (const productId of productIds) {
    const imageCount = rng.int(
      BENCHMARK_CONFIG.IMAGES_PER_PRODUCT.min,
      BENCHMARK_CONFIG.IMAGES_PER_PRODUCT.max,
    );
    const primaryPosition = rng.int(0, imageCount - 1);

    for (let position = 0; position < imageCount; position += 1) {
      batchValues.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`,
      );
      batchParams.push(
        deterministicUuid('hp84-image', imageIndex++),
        productId,
        `https://benchmark.example.com/products/${slugify(productId)}/${position}.jpg`,
        null,
        'HP84 benchmark image',
        position,
        position === primaryPosition,
        800,
        1000,
        null,
        NOW,
        NOW,
      );

      if (batchValues.length >= BENCHMARK_CONFIG.IMAGE_BATCH_SIZE) {
        await flush();
        log(`  images ${inserted}`);
      }
    }
  }

  await flush();
  log(`  images complete: ${inserted}`);
  return inserted;
}

function pickTopKey(counts: Map<string, number>): string {
  let topId = '';
  let topCount = -1;

  for (const [id, count] of counts.entries()) {
    if (count > topCount) {
      topId = id;
      topCount = count;
    }
  }

  return topId;
}

async function analyzeTables(client: Client): Promise<void> {
  log('Running ANALYZE on benchmark tables...');
  await client.query(`
    ANALYZE categories;
    ANALYZE brands;
    ANALYZE designers;
    ANALYZE products;
    ANALYZE product_variants;
    ANALYZE product_images;
  `);
}

async function main(): Promise<void> {
  const connectionString = resolveBenchmarkDatabaseUrl();
  assertBenchmarkTargetLooksSafe(connectionString);

  const shouldSync = process.argv.includes('--sync');
  const shouldReset = process.argv.includes('--reset');

  if (shouldSync) {
    await synchronizeSchema(connectionString);
  }

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    const tableCheck = await client.query<{ exists: boolean }>(
      `SELECT to_regclass('public.products') IS NOT NULL AS exists`,
    );

    if (!tableCheck.rows[0]?.exists && !shouldSync) {
      throw new Error(
        'Benchmark schema is missing. Re-run with --sync to create tables from entities on the benchmark database.',
      );
    }

    if (shouldReset) {
      await resetBenchmarkTables(client);
    }

    const rng = createRng(HP84_BENCHMARK_SEED);
    const categories = buildCategoryTree(rng);
    await insertCategories(client, categories);
    const brands = await insertBrands(client);
    const { approvedDesigners } = await insertUsersAndDesigners(client, rng);
    const {
      productIds,
      categoryProductCounts,
      brandProductCounts,
      designerProductCounts,
    } = await insertProducts(client, rng, categories, brands, approvedDesigners);
    const variantCount = await insertVariants(client, rng, productIds);
    const imageCount = await insertImages(client, rng, productIds);
    await analyzeTables(client);

    const menCategory = categories.find((row) => row.slug === 'men')!;
    const leafCategoryId = pickTopKey(categoryProductCounts);
    const leafCategory = categories.find((row) => row.id === leafCategoryId)!;
    const topBrand = brands.find(
      (brand) => brand.id === pickTopKey(brandProductCounts),
    )!;
    const topDesigner = approvedDesigners.find(
      (designer) => designer.id === pickTopKey(designerProductCounts),
    )!;

    const anchors: BenchmarkAnchors = {
      seededAt: new Date().toISOString(),
      menCategory: {
        id: menCategory.id,
        slug: menCategory.slug,
        path: menCategory.path,
      },
      leafCategory: {
        id: leafCategory.id,
        slug: leafCategory.slug,
        path: leafCategory.path,
        productCount: categoryProductCounts.get(leafCategory.id) ?? 0,
      },
      topBrand: {
        id: topBrand.id,
        slug: topBrand.slug,
        productCount: brandProductCounts.get(topBrand.id) ?? 0,
      },
      topDesigner: {
        id: topDesigner.id,
        slug: topDesigner.slug,
        productCount: designerProductCounts.get(topDesigner.id) ?? 0,
      },
      searchTerms: BENCHMARK_CONFIG.SEARCH_TERMS,
      counts: {
        categories: categories.length,
        brands: brands.length,
        designers: BENCHMARK_CONFIG.DESIGNER_COUNT,
        products: productIds.length,
        productImages: imageCount,
        productVariants: variantCount,
      },
    };

    const anchorsPath = join(__dirname, 'hp84-benchmark-anchors.json');
    writeFileSync(anchorsPath, JSON.stringify(anchors, null, 2));
    log(`Wrote benchmark anchors to ${anchorsPath}`);
    log(JSON.stringify(anchors, null, 2));
  } finally {
    await client.end();
  }
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});
