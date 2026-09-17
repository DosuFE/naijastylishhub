import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import type { UploadedFile } from '../uploads/uploads.service';
import {
  CreateProductDraftDto,
  SellerProductQueryDto,
  UpdateProductDraftDto,
} from './dto';
import { SellerProductsService } from './seller-products.service';

/**
 * Seller-facing listing management.
 *
 * Separate from `/products` (public, read-only) and `/admin/products`
 * (platform staff). Authorisation is by storefront ownership rather than
 * role, because any customer may open a storefront and become a seller — the
 * service resolves and enforces that, so nothing here needs a role guard.
 *
 * Handlers stay thin on purpose: parse, delegate, label the response. Every
 * rule about allowances, quotas and readiness lives in the service, where it
 * can be reused by the admin and bulk-import paths later.
 */
@ApiTags('Seller · Products')
@ApiBearerAuth()
@Controller({ path: 'seller/products', version: '1' })
export class SellerProductsController {
  constructor(private readonly sellerProducts: SellerProductsService) {}

  @Get()
  @ApiOperation({ summary: "List the signed-in seller's listings" })
  async listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SellerProductQueryDto,
  ) {
    return {
      message: 'Listings retrieved',
      data: await this.sellerProducts.listMine(user.id, query),
    };
  }

  @Get(':productId')
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return {
      message: 'Listing retrieved',
      data: await this.sellerProducts.findOwnedOrFail(user.id, productId),
    };
  }

  /**
   * Create a draft with its photographs in one request.
   *
   * `multipart/form-data`: scalar fields as text parts, `variants` and `tags`
   * as JSON strings, images under the repeated `images` field.
   */
  @Post('drafts')
  @ApiOperation({ summary: 'Create a draft listing with images' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images'))
  async createDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProductDraftDto,
    @UploadedFiles() images: UploadedFile[] = [],
  ) {
    return {
      message: 'Draft listing created',
      data: await this.sellerProducts.createDraft(user.id, dto, images),
    };
  }

  @Patch('drafts/:productId')
  @ApiOperation({ summary: 'Update listing details' })
  async updateDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDraftDto,
  ) {
    return {
      message: 'Listing updated',
      data: await this.sellerProducts.updateDraft(user.id, productId, dto),
    };
  }

  @Post(':productId/images')
  @ApiOperation({ summary: 'Add photographs to an existing listing' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images'))
  async addImages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @UploadedFiles() images: UploadedFile[] = [],
  ) {
    return {
      message: 'Images added',
      data: await this.sellerProducts.addImages(user.id, productId, images),
    };
  }

  @Delete(':productId/images/:imageId')
  async removeImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return {
      message: 'Image removed',
      data: await this.sellerProducts.removeImage(user.id, productId, imageId),
    };
  }

  @Patch(':productId/images/:imageId/primary')
  @ApiOperation({ summary: 'Choose the image shown on listing cards' })
  async setPrimaryImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return {
      message: 'Primary image updated',
      data: await this.sellerProducts.setPrimaryImage(
        user.id,
        productId,
        imageId,
      ),
    };
  }

  @Get(':productId/publish-checklist')
  @ApiOperation({ summary: 'What still blocks this listing from publishing' })
  async checklist(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return {
      message: 'Checklist retrieved',
      data: await this.sellerProducts.getPublishChecklist(user.id, productId),
    };
  }

  @Post(':productId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a draft to the catalogue' })
  async publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return {
      message: 'Listing published',
      data: await this.sellerProducts.publish(user.id, productId),
    };
  }

  @Post(':productId/unpublish')
  @HttpCode(HttpStatus.OK)
  async unpublish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return {
      message: 'Listing unpublished',
      data: await this.sellerProducts.unpublish(user.id, productId),
    };
  }

  @Delete(':productId')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    await this.sellerProducts.deleteDraft(user.id, productId);

    return { message: 'Listing deleted', data: null };
  }
}
