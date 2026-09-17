import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Public } from '../../common/decorators/public.decorator';
import { CategoriesService } from './categories.service';

@ApiTags('Catalog · Categories')
@Public()
@Controller({ path: 'categories', version: '1' })
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List active categories' })
  async list() {
    return {
      message: 'Categories retrieved',
      data: await this.categoriesService.listActive(),
    };
  }

  @Get('tree')
  @ApiOperation({ summary: 'Nested category tree for navigation' })
  async tree() {
    return {
      message: 'Category tree retrieved',
      data: await this.categoriesService.getTree(),
    };
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Category detail by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return {
      message: 'Category retrieved',
      data: await this.categoriesService.findBySlug(slug),
    };
  }
}
