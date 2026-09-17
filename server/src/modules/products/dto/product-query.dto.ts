import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import {
  FashionStyle,
  ProductGender,
} from '../../../common/enums/product.enum';

const PRODUCT_SORT_FIELDS = [
  'createdAt',
  'basePrice',
  'ratingAverage',
  'soldCount',
] as const;

export type ProductSortField = (typeof PRODUCT_SORT_FIELDS)[number];

export class ProductQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Free-text search against listing copy.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;

  @ApiPropertyOptional({ description: 'Category slug (includes descendants).' })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  category?: string;

  @ApiPropertyOptional({ description: 'Brand slug.' })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  brand?: string;

  @ApiPropertyOptional({ description: 'Designer storefront slug.' })
  @IsOptional()
  @IsString()
  @MaxLength(170)
  designer?: string;

  @ApiPropertyOptional({ enum: ProductGender })
  @IsOptional()
  @IsEnum(ProductGender)
  gender?: ProductGender;

  @ApiPropertyOptional({ enum: FashionStyle })
  @IsOptional()
  @IsEnum(FashionStyle)
  style?: FashionStyle;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  size?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 5 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(5)
  minRating?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  inStockOnly?: boolean;

  @ApiPropertyOptional({ enum: PRODUCT_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(PRODUCT_SORT_FIELDS)
  declare sortBy?: ProductSortField;

  get validatedSortBy(): ProductSortField {
    if (queryIncludesSortField(this.sortBy)) {
      return this.sortBy;
    }

    return 'createdAt';
  }
}

export class FeaturedProductsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 24, default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(24)
  limit: number = 12;
}

export const PRODUCT_SORT_COLUMNS: Record<ProductSortField, string> = {
  createdAt: 'product.createdAt',
  basePrice: 'product.basePrice',
  ratingAverage: 'product.ratingAverage',
  soldCount: 'product.soldCount',
};

const queryIncludesSortField = (
  value: string | undefined,
): value is ProductSortField =>
  value !== undefined &&
  (PRODUCT_SORT_FIELDS as readonly string[]).includes(value);
