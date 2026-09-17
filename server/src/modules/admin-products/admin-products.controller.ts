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
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { UpdateProductDraftDto } from '../products/dto/update-product-draft.dto';
import type { UploadedFile } from '../uploads/uploads.service';
import { AdminProductsService } from './admin-products.service';
import { AdminCreateProductDto, AdminProductListQueryDto } from './dto';

class AdminProductListItemDto {}
class AdminProductDetailDto {}

@ApiTags('Admin · Products')
@ApiBearerAuth('access-token')
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller({ path: 'admin/products', version: '1' })
export class AdminProductsController {
  constructor(private readonly adminProducts: AdminProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List products for platform administration' })
  @ApiPaginatedResponse(AdminProductListItemDto, 'Admin products')
  @ApiResponse({ status: 403, description: 'Staff role required' })
  async list(@Query() query: AdminProductListQueryDto) {
    return {
      message: 'Products retrieved',
      data: await this.adminProducts.list(query),
    };
  }

  @Get(':productId')
  @ApiOperation({ summary: 'View a product for administration' })
  @ApiResponse({ status: 200, type: AdminProductDetailDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async findOne(@Param('productId', ParseUUIDPipe) productId: string) {
    return {
      message: 'Product retrieved',
      data: await this.adminProducts.findById(productId),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a product for a designated seller' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @UseInterceptors(FilesInterceptor('images'))
  async create(
    @Body() dto: AdminCreateProductDto,
    @UploadedFiles() images: UploadedFile[] = [],
  ) {
    return {
      message: 'Product created',
      data: await this.adminProducts.create(dto, images),
    };
  }

  @Patch(':productId')
  @ApiOperation({ summary: 'Update a product' })
  async update(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDraftDto,
  ) {
    return {
      message: 'Product updated',
      data: await this.adminProducts.update(productId, dto),
    };
  }

  @Delete(':productId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft-delete a draft product' })
  async remove(@Param('productId', ParseUUIDPipe) productId: string) {
    await this.adminProducts.remove(productId);

    return { message: 'Product deleted', data: null };
  }

  @Post(':productId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a product using seller publish rules' })
  @ApiResponse({ status: 422, description: 'Publish checklist failed' })
  async publish(@Param('productId', ParseUUIDPipe) productId: string) {
    return {
      message: 'Product published',
      data: await this.adminProducts.publish(productId),
    };
  }

  @Post(':productId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish a product' })
  async unpublish(@Param('productId', ParseUUIDPipe) productId: string) {
    return {
      message: 'Product unpublished',
      data: await this.adminProducts.unpublish(productId),
    };
  }

  @Post(':productId/images')
  @ApiOperation({ summary: 'Add images to a product' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images'))
  async addImages(
    @Param('productId', ParseUUIDPipe) productId: string,
    @UploadedFiles() images: UploadedFile[] = [],
  ) {
    return {
      message: 'Images added',
      data: await this.adminProducts.addImages(productId, images),
    };
  }

  @Delete(':productId/images/:imageId')
  @HttpCode(HttpStatus.OK)
  async removeImage(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return {
      message: 'Image removed',
      data: await this.adminProducts.removeImage(productId, imageId),
    };
  }

  @Patch(':productId/images/:imageId/primary')
  @ApiOperation({ summary: 'Set the primary product image' })
  async setPrimaryImage(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return {
      message: 'Primary image updated',
      data: await this.adminProducts.setPrimaryImage(productId, imageId),
    };
  }
}
