import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { Category } from './entities/category.entity';
import {
  CategoryPublicDetail,
  CategoryPublicSummary,
  CategoryTreeNode,
} from './types/category-public.types';
import { buildCategoryTree } from './utils/build-category-tree.util';
import {
  toCategoryPublicDetail,
  toCategoryPublicSummary,
} from './utils/to-category-public.util';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    private readonly redisService: RedisService,
  ) {}

  async listActive(): Promise<CategoryPublicSummary[]> {
    const rows = await this.categories.find({
      where: { isActive: true },
      order: { depth: 'ASC', position: 'ASC', name: 'ASC' },
    });

    return rows.map(toCategoryPublicSummary);
  }

  async getTree(): Promise<CategoryTreeNode[]> {
    const cached = await this.readTreeCache();

    if (cached) {
      return cached;
    }

    const summaries = await this.listActive();
    const tree = buildCategoryTree(summaries);

    await this.writeTreeCache(tree);

    return tree;
  }

  async findBySlug(slug: string): Promise<CategoryPublicDetail> {
    const category = await this.categories.findOne({
      where: { slug, isActive: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    const [children, breadcrumb] = await Promise.all([
      this.categories.find({
        where: { parentId: category.id, isActive: true },
        order: { position: 'ASC', name: 'ASC' },
      }),
      this.buildBreadcrumb(category),
    ]);

    return toCategoryPublicDetail(category, { children, breadcrumb });
  }

  /**
   * Resolves a category slug to its own id plus all active descendant ids.
   * Uses materialized `path` values — no recursive queries or duplicated ids.
   */
  async resolveDescendantCategoryIds(slug: string): Promise<string[]> {
    const category = await this.categories.findOne({
      where: { slug, isActive: true },
      select: { id: true, path: true },
    });

    if (!category?.path) {
      return [];
    }

    const descendants = await this.categories
      .createQueryBuilder('category')
      .select('category.id', 'id')
      .where('category.isActive = :isActive', { isActive: true })
      .andWhere(
        '(category.id = :categoryId OR category.path LIKE :pathPrefix)',
        {
          categoryId: category.id,
          pathPrefix: `${category.path}/%`,
        },
      )
      .getRawMany<{ id: string }>();

    return descendants.map((row) => row.id);
  }

  private async buildBreadcrumb(category: Category): Promise<Category[]> {
    if (!category.path) {
      return [category];
    }

    const slugs = category.path.split('/');
    const ancestors = await this.categories.find({
      where: slugs.map((ancestorSlug) => ({
        slug: ancestorSlug,
        isActive: true,
      })),
    });

    const bySlug = new Map(ancestors.map((row) => [row.slug, row]));

    return slugs
      .map((ancestorSlug) => bySlug.get(ancestorSlug))
      .filter((row): row is Category => Boolean(row));
  }

  private async readTreeCache(): Promise<CategoryTreeNode[] | null> {
    try {
      const raw = await this.redisService
        .getClient()
        .get(CacheKeys.categoryTree);

      return raw ? (JSON.parse(raw) as CategoryTreeNode[]) : null;
    } catch {
      return null;
    }
  }

  private async writeTreeCache(tree: CategoryTreeNode[]): Promise<void> {
    try {
      await this.redisService
        .getClient()
        .set(CacheKeys.categoryTree, JSON.stringify(tree), {
          EX: CacheTtl.CATEGORIES,
        });
    } catch {
      // Cache misses must not break catalog reads.
    }
  }
}
