import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Repository } from 'typeorm';

import {
  ProductFulfilmentType,
  ProductStatus,
} from '../../common/enums/product.enum';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { slugifyUnique } from '../../common/utils/slug.util';
import { paginate } from '../../common/utils/pagination.util';
import type { StoredImage } from '../../infrastructure/storage/storage.types';
import { Category } from '../categories/entities/category.entity';
import {
  DesignersService,
  type SellerSpace,
} from '../designers/designers.service';
import { StoreSubscription } from '../designers/entities/store-subscription.entity';
import { UploadsService, type UploadedFile } from '../uploads/uploads.service';
import type {
  CreateProductDraftDto,
  ProductVariantDto,
  SellerProductQueryDto,
  UpdateProductDraftDto,
} from './dto';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductListCacheService } from './product-list-cache.service';

/** A single unmet requirement blocking publication. */
export interface PublishIssue {
  field: string;
  message: string;
}

@Injectable()
export class SellerProductsService {
  private readonly logger = new Logger(SellerProductsService.name);

  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly images: Repository<ProductImage>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
    private readonly designers: DesignersService,
    private readonly uploads: UploadsService,
    private readonly dataSource: DataSource,
    private readonly productListCache: ProductListCacheService,
  ) {}

  // ---------------------------------------------------------------- create

  /**
   * Creates a draft listing together with its photographs.
   *
   * Storage is not transactional and the database is, so the two are ordered
   * deliberately: bytes are written first, and if the transaction then fails
   * the blobs are deleted. The reverse order would risk rows pointing at
   * images that were never stored, which is the worse failure — a broken
   * listing is visible to buyers, an orphaned blob is not.
   */
  async createDraft(
    userId: string,
    dto: CreateProductDraftDto,
    files: UploadedFile[],
  ): Promise<Product> {
    const designer = await this.designers.requireStorefront(userId);
    const space = await this.designers.getSpace(designer);

    this.assertImageAllowance(files.length, 0, space);
    this.assertPricing(dto.basePrice, dto.discountPrice);

    const category = await this.requireLeafCategory(dto.categoryId);
    const variants = this.normaliseVariants(dto.variants);

    const stored = await this.uploads.uploadImages(
      files,
      `products/${designer.id}`,
    );

    try {
      const productId = await this.dataSource.transaction(async (manager) => {
        const product = manager.create(Product, {
          ...this.toProductFields(dto),
          name: dto.name,
          slug: slugifyUnique(dto.name),
          basePrice: dto.basePrice,
          categoryId: category.id,
          status: ProductStatus.DRAFT,
          sellerId: userId,
          designerId: designer.id,
          publishedAt: null,
          ...this.rollUpInventory(variants),
        });

        const saved = await manager.save(Product, product);

        await manager.save(
          ProductVariant,
          variants.map((variant) =>
            manager.create(ProductVariant, {
              ...variant,
              productId: saved.id,
            }),
          ),
        );

        await manager.save(
          ProductImage,
          stored.map((image, index) =>
            manager.create(ProductImage, {
              ...this.toImageFields(image),
              productId: saved.id,
              altText: dto.name,
              position: index,
              isPrimary: index === 0,
            }),
          ),
        );

        return saved.id;
      });

      return this.findOwnedOrFail(userId, productId);
    } catch (error) {
      await this.uploads.discard(stored.map((image) => image.publicId));
      throw error;
    }
  }

  // ---------------------------------------------------------------- update

  async updateDraft(
    userId: string,
    productId: string,
    dto: UpdateProductDraftDto,
  ): Promise<Product> {
    const product = await this.findOwnedOrFail(userId, productId);
    const wasActive = product.status === ProductStatus.ACTIVE;

    this.assertPricing(
      dto.basePrice ?? product.basePrice,
      dto.discountPrice ?? product.discountPrice ?? undefined,
    );

    if (dto.categoryId) {
      await this.requireLeafCategory(dto.categoryId);
    }

    await this.dataSource.transaction(async (manager) => {
      Object.assign(product, this.toProductFields(dto));

      if (dto.name) {
        product.name = dto.name;
      }
      if (dto.basePrice !== undefined) {
        product.basePrice = dto.basePrice;
      }
      if (dto.categoryId) {
        product.categoryId = dto.categoryId;
      }

      // Variants are replaced rather than merged: the seller's form always
      // submits the complete size/colour grid, so anything absent was removed.
      if (dto.variants) {
        const variants = this.normaliseVariants(dto.variants);

        await manager.delete(ProductVariant, { productId: product.id });
        await manager.save(
          ProductVariant,
          variants.map((variant) =>
            manager.create(ProductVariant, {
              ...variant,
              productId: product.id,
            }),
          ),
        );

        Object.assign(product, this.rollUpInventory(variants));
      }

      await manager.save(Product, product);
    });

    if (wasActive) {
      await this.productListCache.invalidate();
    }

    return this.findOwnedOrFail(userId, productId);
  }

  // ---------------------------------------------------------------- images

  async addImages(
    userId: string,
    productId: string,
    files: UploadedFile[],
  ): Promise<Product> {
    if (files.length === 0) {
      throw new BadRequestException('No images were provided');
    }

    const product = await this.findOwnedOrFail(userId, productId);
    const wasActive = product.status === ProductStatus.ACTIVE;
    const designer = await this.designers.requireStorefront(userId);
    const space = await this.designers.getSpace(designer);

    const existing = await this.images.count({ where: { productId } });

    this.assertImageAllowance(files.length, existing, space);

    const stored = await this.uploads.uploadImages(
      files,
      `products/${designer.id}`,
    );

    try {
      await this.images.save(
        stored.map((image, index) =>
          this.images.create({
            ...this.toImageFields(image),
            productId,
            altText: product.name,
            position: existing + index,
            isPrimary: existing === 0 && index === 0,
          }),
        ),
      );
    } catch (error) {
      await this.uploads.discard(stored.map((image) => image.publicId));
      throw error;
    }

    if (wasActive) {
      await this.productListCache.invalidate();
    }

    return this.findOwnedOrFail(userId, productId);
  }

  /**
   * Removes an image, keeping positions contiguous and the listing always in
   * possession of a primary. The blob is deleted only after the row is gone,
   * so a storage failure can never orphan the record.
   */
  async removeImage(
    userId: string,
    productId: string,
    imageId: string,
  ): Promise<Product> {
    const product = await this.findOwnedOrFail(userId, productId);
    const wasActive = product.status === ProductStatus.ACTIVE;

    const image = await this.images.findOne({
      where: { id: imageId, productId },
    });

    if (!image) {
      throw new NotFoundException('Image not found on this listing');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(ProductImage, { id: imageId });

      const remaining = await manager.find(ProductImage, {
        where: { productId },
        order: { position: 'ASC' },
      });

      remaining.forEach((item, index) => {
        item.position = index;
        item.isPrimary = index === 0;
      });

      if (remaining.length > 0) {
        await manager.save(ProductImage, remaining);
      }
    });

    if (image.publicId) {
      await this.uploads.discard([image.publicId]);
    }

    if (wasActive) {
      await this.productListCache.invalidate();
    }

    return this.findOwnedOrFail(userId, productId);
  }

  async setPrimaryImage(
    userId: string,
    productId: string,
    imageId: string,
  ): Promise<Product> {
    const product = await this.findOwnedOrFail(userId, productId);
    const wasActive = product.status === ProductStatus.ACTIVE;

    const images = await this.images.find({
      where: { productId },
      order: { position: 'ASC' },
    });

    if (!images.some((image) => image.id === imageId)) {
      throw new NotFoundException('Image not found on this listing');
    }

    await this.images.save(
      images.map((image) => {
        image.isPrimary = image.id === imageId;
        return image;
      }),
    );

    if (wasActive) {
      await this.productListCache.invalidate();
    }

    return this.findOwnedOrFail(userId, productId);
  }

  // --------------------------------------------------------------- publish

  /**
   * Moves a draft into the catalogue.
   *
   * Three gates, in ascending cost: the tenancy must be paid for, the plan's
   * listing quota must have room, and the listing itself must be complete.
   * Completeness is reported as a list rather than the first failure, so the
   * seller can fix everything in one pass instead of playing whack-a-mole.
   */
  async publish(userId: string, productId: string): Promise<Product> {
    const product = await this.findOwnedOrFail(userId, productId);

    if (product.status === ProductStatus.ACTIVE) {
      return product;
    }

    const designer = await this.designers.requireStorefront(userId);
    const space = await this.designers.getSpace(designer);
    const subscription = this.designers.requirePaidSpace(space);

    await this.assertListingQuota(designer.id, space);

    const issues = this.collectPublishIssues(product);

    if (issues.length > 0) {
      throw new UnprocessableEntityException({
        message: 'This listing is not ready to publish',
        issues,
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        Product,
        { id: product.id },
        { status: ProductStatus.ACTIVE, publishedAt: new Date() },
      );

      // Counters are incremented in SQL rather than read-modify-write so two
      // concurrent publishes cannot both write the same value.
      await manager.increment(
        StoreSubscription,
        { id: subscription.id },
        'listingsUsed',
        1,
      );
    });

    await this.productListCache.invalidate();

    return this.findOwnedOrFail(userId, productId);
  }

  async unpublish(userId: string, productId: string): Promise<Product> {
    const product = await this.findOwnedOrFail(userId, productId);

    if (product.status !== ProductStatus.ACTIVE) {
      return product;
    }

    await this.products.update(
      { id: product.id },
      { status: ProductStatus.DRAFT },
    );

    await this.productListCache.invalidate();

    return this.findOwnedOrFail(userId, productId);
  }

  /** Exposed so the seller UI can show a readiness checklist before publish. */
  async getPublishChecklist(
    userId: string,
    productId: string,
  ): Promise<{ ready: boolean; issues: PublishIssue[] }> {
    const product = await this.findOwnedOrFail(userId, productId);
    const issues = this.collectPublishIssues(product);

    return { ready: issues.length === 0, issues };
  }

  // ------------------------------------------------------------------ read

  async listMine(
    userId: string,
    query: SellerProductQueryDto,
  ): Promise<PaginatedResult<Product>> {
    const [items, total] = await this.products.findAndCount({
      where: {
        sellerId: userId,
        ...(query.status ? { status: query.status } : {}),
        ...(query.search ? { name: ILike(`%${query.search}%`) } : {}),
      },
      relations: { images: true, variants: true, category: true },
      order: { [query.sortBy ?? 'createdAt']: query.sortOrder },
      skip: query.skip,
      take: query.limit,
    });

    return paginate(items, total, query.page, query.limit);
  }

  async findOwnedOrFail(userId: string, productId: string): Promise<Product> {
    const product = await this.products.findOne({
      where: { id: productId },
      relations: { images: true, variants: true, category: true },
      order: { images: { position: 'ASC' } },
    });

    if (!product) {
      throw new NotFoundException('Listing not found');
    }

    // Reported as 403 only after existence is confirmed; probing for ids is
    // not a concern here because they are UUIDs.
    if (product.sellerId !== userId) {
      throw new ForbiddenException('This listing belongs to another seller');
    }

    return product;
  }

  async deleteDraft(userId: string, productId: string): Promise<void> {
    const product = await this.findOwnedOrFail(userId, productId);

    if (product.status === ProductStatus.ACTIVE) {
      throw new BadRequestException(
        'Unpublish this listing before deleting it',
      );
    }

    const publicIds = (product.images ?? [])
      .map((image) => image.publicId)
      .filter((publicId): publicId is string => Boolean(publicId));

    // Soft delete: orders reference products historically, so the row must
    // survive even when the seller removes the listing.
    await this.products.softDelete({ id: product.id });
    await this.uploads.discard(publicIds);
  }

  // ------------------------------------------------------------- internals

  private assertImageAllowance(
    incoming: number,
    existing: number,
    space: SellerSpace,
  ): void {
    if (incoming === 0) {
      return;
    }

    if (existing + incoming > space.imageAllowance) {
      throw new UnprocessableEntityException(
        space.hasActiveSpace
          ? `Your plan allows ${space.imageAllowance} images per listing (${existing} already uploaded)`
          : `Drafts are limited to ${space.imageAllowance} images until you rent store space`,
      );
    }
  }

  private assertPricing(basePrice: number, discountPrice?: number): void {
    if (discountPrice !== undefined && discountPrice >= basePrice) {
      throw new BadRequestException(
        'The discount price must be lower than the base price',
      );
    }
  }

  /**
   * Listings hang off leaf categories only. Attaching stock to a department
   * such as "Men" would make it unreachable through the normal browse path.
   */
  private async requireLeafCategory(categoryId: string): Promise<Category> {
    const category = await this.categories.findOne({
      where: { id: categoryId },
    });

    if (!category || !category.isActive) {
      throw new BadRequestException('Category not found');
    }

    const childCount = await this.categories.count({
      where: { parentId: category.id },
    });

    if (childCount > 0) {
      throw new BadRequestException(
        `Choose a specific category within ${category.name}`,
      );
    }

    return category;
  }

  private async assertListingQuota(
    designerId: string,
    space: SellerSpace,
  ): Promise<void> {
    if (space.listingLimit === null) {
      return;
    }

    const published = await this.products.count({
      where: { designerId, status: ProductStatus.ACTIVE },
    });

    if (published >= space.listingLimit) {
      throw new UnprocessableEntityException(
        `Your plan allows ${space.listingLimit} published listings. Unpublish one or move to a larger space.`,
      );
    }
  }

  /** Defaults a single one-size variant so simple listings need no grid. */
  private normaliseVariants(
    variants: ProductVariantDto[] | undefined,
  ): ProductVariantDto[] {
    if (!variants?.length) {
      return [{ size: 'ONE_SIZE', color: 'DEFAULT', stock: 0 }];
    }

    const seen = new Set<string>();

    return variants.map((variant) => {
      const size = variant.size?.trim() || 'ONE_SIZE';
      const color = variant.color?.trim() || 'DEFAULT';
      const key = `${size.toLowerCase()}|${color.toLowerCase()}`;

      // The database enforces this with a unique index; catching it here turns
      // a 500 from a constraint violation into a message the seller can act on.
      if (seen.has(key)) {
        throw new BadRequestException(`Duplicate variant: ${size} / ${color}`);
      }

      seen.add(key);

      return { ...variant, size, color };
    });
  }

  /** Denormalised facets so listing queries never join the variant table. */
  private rollUpInventory(variants: ProductVariantDto[]) {
    return {
      availableSizes: [...new Set(variants.map((v) => v.size ?? 'ONE_SIZE'))],
      availableColors: [...new Set(variants.map((v) => v.color ?? 'DEFAULT'))],
      totalStock: variants.reduce((total, v) => total + v.stock, 0),
    };
  }

  private collectPublishIssues(product: Product): PublishIssue[] {
    const issues: PublishIssue[] = [];

    if (!product.images?.length) {
      issues.push({
        field: 'images',
        message: 'Add at least one photograph',
      });
    }

    if (!product.description?.trim()) {
      issues.push({
        field: 'description',
        message: 'Describe the piece — fabric, fit and finishing',
      });
    }

    if (product.basePrice <= 0) {
      issues.push({ field: 'basePrice', message: 'Set a price above zero' });
    }

    if (!product.variants?.length) {
      issues.push({
        field: 'variants',
        message: 'Add at least one size or colour option',
      });
    }

    // Made-to-order stock is produced on demand, so only ready-to-wear needs
    // inventory on hand before it can be offered.
    const isReadyToWear =
      product.fulfilmentType === ProductFulfilmentType.READY_TO_WEAR;

    if (isReadyToWear && product.totalStock <= 0) {
      issues.push({
        field: 'variants',
        message: 'Ready-to-wear listings need stock on at least one variant',
      });
    }

    if (!isReadyToWear && product.productionDays <= 0) {
      issues.push({
        field: 'productionDays',
        message: 'State how many days production takes',
      });
    }

    return issues;
  }

  private toImageFields(image: StoredImage) {
    return {
      url: image.url,
      publicId: image.publicId,
      width: image.width,
      height: image.height,
      blurDataUrl: image.blurDataUrl,
    };
  }

  /** Optional scalar fields, with `undefined` left untouched on update. */
  private toProductFields(dto: UpdateProductDraftDto) {
    const fields = {
      shortDescription: dto.shortDescription,
      description: dto.description,
      discountPrice: dto.discountPrice,
      brandId: dto.brandId,
      gender: dto.gender,
      style: dto.style,
      fulfilmentType: dto.fulfilmentType,
      material: dto.material,
      careInstructions: dto.careInstructions,
      deliveryFee: dto.deliveryFee,
      locationState: dto.locationState,
      productionDays: dto.productionDays,
      isCustomizable: dto.isCustomizable,
      requiresMeasurements: dto.requiresMeasurements,
      tags: dto.tags,
    };

    return Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    );
  }
}
