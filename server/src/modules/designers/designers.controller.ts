import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { Public } from '../../common/decorators/public.decorator';
import {
  DesignerListQueryDto,
  DesignerProductsQueryDto,
} from './dto/designer-list-query.dto';
import { DesignersPublicService } from './designers-public.service';

class DesignerPublicSummaryDto {}

@ApiTags('Catalog · Designers')
@Public()
@Controller({ path: 'designers', version: '1' })
export class DesignersController {
  constructor(private readonly designersPublic: DesignersPublicService) {}

  @Get()
  @ApiOperation({ summary: 'List approved designer storefronts' })
  @ApiPaginatedResponse(
    DesignerPublicSummaryDto,
    'Approved designer storefronts',
  )
  async list(@Query() query: DesignerListQueryDto) {
    return {
      message: 'Designers retrieved',
      data: await this.designersPublic.list(query),
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Designer storefront profile and public products' })
  async findBySlug(
    @Param('slug') slug: string,
    @Query() productsQuery: DesignerProductsQueryDto,
  ) {
    return {
      message: 'Designer storefront retrieved',
      data: await this.designersPublic.findBySlug(slug, productsQuery),
    };
  }
}
