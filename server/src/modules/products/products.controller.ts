import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { Public } from '../../common/decorators/public.decorator';
import {
  FeaturedProductsQueryDto,
  ProductQueryDto,
} from './dto/product-query.dto';
import { ProductsService } from './products.service';

class ProductCardDto {}

@ApiTags('Catalog · Products')
@Public()
@Controller({ path: 'products', version: '1' })
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Browse published products' })
  @ApiPaginatedResponse(ProductCardDto, 'Published products')
  async list(@Query() query: ProductQueryDto) {
    return {
      message: 'Products retrieved',
      data: await this.productsService.list(query),
    };
  }

  @Get('featured')
  @ApiOperation({ summary: 'Featured published products' })
  async featured(@Query() query: FeaturedProductsQueryDto) {
    return {
      message: 'Featured products retrieved',
      data: await this.productsService.listFeatured(query),
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Product detail by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return {
      message: 'Product retrieved',
      data: await this.productsService.findBySlug(slug),
    };
  }
}
