import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { DesignerVerificationLevel } from '../../../common/enums/designer.enum';

const DESIGNER_SORT_FIELDS = [
  'storeName',
  'ratingAverage',
  'productCount',
  'createdAt',
] as const;

export type DesignerSortField = (typeof DESIGNER_SORT_FIELDS)[number];

export class DesignerListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Matches storefront name, city, state, or bio.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({
    description: 'When true, returns designers currently accepting orders.',
  })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  acceptingOrders?: boolean;

  @ApiPropertyOptional({ enum: DesignerVerificationLevel })
  @IsOptional()
  @IsEnum(DesignerVerificationLevel)
  verificationLevel?: DesignerVerificationLevel;

  @ApiPropertyOptional({ enum: DESIGNER_SORT_FIELDS, default: 'storeName' })
  @IsOptional()
  @IsIn(DESIGNER_SORT_FIELDS)
  declare sortBy?: DesignerSortField;

  get validatedSortBy(): DesignerSortField {
    if (
      this.sortBy !== undefined &&
      (DESIGNER_SORT_FIELDS as readonly string[]).includes(this.sortBy)
    ) {
      return this.sortBy;
    }

    return 'storeName';
  }
}

export class DesignerProductsQueryDto extends PaginationQueryDto {}

export const DESIGNER_SORT_COLUMNS: Record<DesignerSortField, string> = {
  storeName: 'designer.storeName',
  ratingAverage: 'designer.ratingAverage',
  productCount: 'designer.productCount',
  createdAt: 'designer.createdAt',
};
