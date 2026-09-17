import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { paginate } from '../../common/utils/pagination.util';
import { DesignersService } from '../designers/designers.service';
import type { UpdateProductDraftDto } from '../products/dto';
import { Product } from '../products/entities/product.entity';
import { SellerProductsService } from '../products/seller-products.service';
import type { UploadedFile } from '../uploads/uploads.service';
import { UsersService } from '../users/users.service';
import type { AdminCreateProductDto } from './dto/admin-create-product.dto';
import type { AdminProductListQueryDto } from './dto/admin-product-list-query.dto';
import type {
  AdminProductDetail,
  AdminProductListItem,
} from './types/admin-product.types';
import {
  toAdminProductDetail,
  toAdminProductListItem,
} from './utils/to-admin-product.util';

@Injectable()
export class AdminProductsService {
  private static readonly LIST_RELATIONS = {
    images: true,
    variants: true,
    category: true,
    brand: true,
    designer: true,
    seller: true,
  } as const;

  private static readonly DETAIL_RELATIONS = {
    ...AdminProductsService.LIST_RELATIONS,
  } as const;

  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    private readonly sellerProducts: SellerProductsService,
    private readonly usersService: UsersService,
    private readonly designersService: DesignersService,
  ) {}

  async list(
    query: AdminProductListQueryDto,
  ): Promise<PaginatedResult<AdminProductListItem>> {
    const qb = this.products
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand')
      .leftJoinAndSelect('product.designer', 'designer')
      .leftJoinAndSelect('product.seller', 'seller')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('product.variants', 'variants');

    if (query.status) {
      qb.andWhere('product.status = :status', { status: query.status });
    }

    if (query.search?.trim()) {
      qb.andWhere('product.name ILIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    if (query.categoryId) {
      qb.andWhere('product.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.brandId) {
      qb.andWhere('product.brandId = :brandId', { brandId: query.brandId });
    }

    if (query.designerId) {
      qb.andWhere('product.designerId = :designerId', {
        designerId: query.designerId,
      });
    }

    if (query.sellerUserId) {
      qb.andWhere('product.sellerId = :sellerUserId', {
        sellerUserId: query.sellerUserId,
      });
    }

    const sortColumn = query.sortBy ?? 'createdAt';
    const allowedSort = new Set([
      'createdAt',
      'updatedAt',
      'name',
      'status',
      'basePrice',
      'publishedAt',
    ]);
    const orderBy = allowedSort.has(sortColumn) ? sortColumn : 'createdAt';

    qb.orderBy(`product.${orderBy}`, query.sortOrder)
      .skip(query.skip)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();

    return paginate(
      items.map(toAdminProductListItem),
      total,
      query.page,
      query.limit,
    );
  }

  async findById(productId: string): Promise<AdminProductDetail> {
    const product = await this.findEntityOrFail(productId);

    return toAdminProductDetail(product);
  }

  async create(
    dto: AdminCreateProductDto,
    files: UploadedFile[],
  ): Promise<AdminProductDetail> {
    await this.assertValidSellerUser(dto.sellerUserId);

    const { sellerUserId, ...createDto } = dto;
    const product = await this.sellerProducts.createDraft(
      sellerUserId,
      createDto,
      files,
    );

    return toAdminProductDetail(await this.findEntityOrFail(product.id));
  }

  async update(
    productId: string,
    dto: UpdateProductDraftDto,
  ): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.updateDraft(sellerUserId, productId, dto);

    return this.findById(productId);
  }

  async remove(productId: string): Promise<void> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.deleteDraft(sellerUserId, productId);
  }

  async publish(productId: string): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.publish(sellerUserId, productId);

    return this.findById(productId);
  }

  async unpublish(productId: string): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.unpublish(sellerUserId, productId);

    return this.findById(productId);
  }

  async addImages(
    productId: string,
    files: UploadedFile[],
  ): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.addImages(sellerUserId, productId, files);

    return this.findById(productId);
  }

  async removeImage(
    productId: string,
    imageId: string,
  ): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.removeImage(sellerUserId, productId, imageId);

    return this.findById(productId);
  }

  async setPrimaryImage(
    productId: string,
    imageId: string,
  ): Promise<AdminProductDetail> {
    const sellerUserId = await this.resolveSellerUserId(productId);

    await this.sellerProducts.setPrimaryImage(sellerUserId, productId, imageId);

    return this.findById(productId);
  }

  private async findEntityOrFail(productId: string): Promise<Product> {
    const product = await this.products.findOne({
      where: { id: productId },
      relations: AdminProductsService.DETAIL_RELATIONS,
      order: { images: { position: 'ASC' } },
    });

    if (!product) {
      throw new NotFoundException('Listing not found');
    }

    return product;
  }

  private async resolveSellerUserId(productId: string): Promise<string> {
    const product = await this.products.findOne({
      where: { id: productId },
      select: { id: true, sellerId: true },
    });

    if (!product) {
      throw new NotFoundException('Listing not found');
    }

    if (!product.sellerId) {
      throw new BadRequestException(
        'This listing has no seller assignment and cannot be managed through seller workflows',
      );
    }

    return product.sellerId;
  }

  private async assertValidSellerUser(sellerUserId: string): Promise<void> {
    await this.usersService.findByIdOrFail(sellerUserId);
    await this.designersService.requireStorefront(sellerUserId);
  }
}
