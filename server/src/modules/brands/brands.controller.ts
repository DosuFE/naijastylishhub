import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { BrandsService } from './brands.service';
import { BrandListQueryDto } from './dto/brand-list-query.dto';

class BrandPublicSummaryDto {}

@ApiTags('Catalog · Brands')
@Public()
@Controller({ path: 'brands', version: '1' })
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOperation({ summary: 'List active brands' })
  @ApiPaginatedResponse(BrandPublicSummaryDto, 'Active brands')
  async list(@Query() query: BrandListQueryDto) {
    return {
      message: 'Brands retrieved',
      data: await this.brandsService.list(query),
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Brand detail by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return {
      message: 'Brand retrieved',
      data: await this.brandsService.findBySlug(slug),
    };
  }
}
