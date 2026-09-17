import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StorePlan } from '../../modules/designers/entities/store-plan.entity';
import { Category } from '../../modules/categories/entities/category.entity';
import { ProductGender } from '../../common/enums/product.enum';
import { CATEGORY_SEED, type CategorySeed } from './categories.seed';
import { STORE_PLAN_SEED } from './store-plans.seed';

/**
 * Idempotent reference-data seeding.
 *
 * Everything here is matched on `slug` and updated in place, so the command is
 * safe to re-run after editing the seed files — re-running is in fact the
 * intended way to publish taxonomy or pricing changes.
 */
@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    @InjectRepository(StorePlan)
    private readonly plans: Repository<StorePlan>,
  ) {}

  async run(): Promise<void> {
    const plans = await this.seedStorePlans();
    const categories = await this.seedCategories();

    this.logger.log(
      `Seed complete — ${plans} store plans, ${categories} categories.`,
    );
  }

  private async seedStorePlans(): Promise<number> {
    for (const seed of STORE_PLAN_SEED) {
      const existing = await this.plans.findOne({
        where: { slug: seed.slug },
        withDeleted: true,
      });

      await this.plans.save(
        this.plans.create({ ...existing, ...seed, deletedAt: null }),
      );
    }

    return STORE_PLAN_SEED.length;
  }

  private async seedCategories(): Promise<number> {
    let count = 0;

    for (const [index, department] of CATEGORY_SEED.entries()) {
      count += await this.upsertBranch(department, {
        parentId: null,
        depth: 0,
        parentPath: '',
        gender: department.gender,
        position: index,
      });
    }

    return count;
  }

  /**
   * Writes one node then recurses into its children. `path` and `depth` are
   * derived here rather than by the caller so a nested tree of any shape stays
   * consistent, and breadcrumbs never need a recursive query at read time.
   */
  private async upsertBranch(
    seed: CategorySeed,
    context: {
      parentId: string | null;
      depth: number;
      parentPath: string;
      gender: ProductGender;
      position: number;
    },
  ): Promise<number> {
    const path = context.parentPath
      ? `${context.parentPath}/${seed.slug}`
      : seed.slug;

    const existing = await this.categories.findOne({
      where: { slug: seed.slug },
      withDeleted: true,
    });

    const saved = await this.categories.save(
      this.categories.create({
        ...existing,
        name: seed.name,
        slug: seed.slug,
        description: seed.description ?? null,
        culturalMeaning: seed.culturalMeaning ?? null,
        originRegion: seed.originRegion ?? null,
        occasions: seed.occasions ?? null,
        iconName: seed.iconName ?? null,
        parentId: context.parentId,
        depth: context.depth,
        path,
        gender: context.gender,
        position: context.position,
        isActive: true,
        // Departments anchor the homepage panel; leaves are merchandised by hand.
        isFeatured: context.depth === 0,
        metaTitle: `${seed.name} | NaijaStyleHub`,
        metaDescription: seed.description ?? null,
        deletedAt: null,
      }),
    );

    let count = 1;

    for (const [index, child] of (seed.children ?? []).entries()) {
      count += await this.upsertBranch(child, {
        parentId: saved.id,
        depth: context.depth + 1,
        parentPath: path,
        gender: context.gender,
        position: index,
      });
    }

    return count;
  }
}
