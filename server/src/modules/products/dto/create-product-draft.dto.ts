import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

import { JsonField } from '../../../common/decorators/json-field.decorator';
import { NIGERIAN_STATES } from '../../../common/constants/nigeria.constant';
import {
  FashionStyle,
  ProductFulfilmentType,
  ProductGender,
} from '../../../common/enums/product.enum';
import { ProductVariantDto } from './product-variant.dto';

/**
 * A new listing, submitted as `multipart/form-data` alongside its photographs.
 *
 * Structured fields (`variants`, `tags`) arrive as JSON strings because
 * multipart cannot express nested values; `@JsonField()` decodes them before
 * validation.
 */
export class CreateProductDraftDto {
  @ApiProperty({ example: 'Royal Blue Agbada with Gold Embroidery' })
  @IsString()
  @MinLength(5)
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ maxLength: 320 })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  shortDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiProperty({ example: 78000, description: 'Naira, before any discount.' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  basePrice: number;

  @ApiPropertyOptional({ example: 65000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountPrice?: number;

  @ApiProperty({ format: 'uuid', description: 'Leaf category, e.g. Agbada.' })
  @IsUUID()
  categoryId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiPropertyOptional({ enum: ProductGender, default: ProductGender.UNISEX })
  @IsOptional()
  @IsEnum(ProductGender)
  gender?: ProductGender;

  @ApiPropertyOptional({ enum: FashionStyle })
  @IsOptional()
  @IsEnum(FashionStyle)
  style?: FashionStyle;

  @ApiPropertyOptional({
    enum: ProductFulfilmentType,
    default: ProductFulfilmentType.READY_TO_WEAR,
  })
  @IsOptional()
  @IsEnum(ProductFulfilmentType)
  fulfilmentType?: ProductFulfilmentType;

  @ApiPropertyOptional({ example: 'Swiss lace with cotton lining' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  material?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  careInstructions?: string;

  @ApiPropertyOptional({ example: 2000, description: '0 means free delivery.' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  deliveryFee?: number;

  @ApiPropertyOptional({ enum: NIGERIAN_STATES, example: 'Lagos' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  locationState?: string;

  @ApiPropertyOptional({
    example: 7,
    description: 'Working days needed for made-to-order pieces.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  productionDays?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isCustomizable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  requiresMeasurements?: boolean;

  @ApiPropertyOptional({
    type: [String],
    description: 'JSON array when sent as multipart, e.g. ["owambe","lace"].',
  })
  @IsOptional()
  @JsonField()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(15)
  tags?: string[];

  @ApiPropertyOptional({
    type: [ProductVariantDto],
    description:
      'JSON array when sent as multipart. Omit for a single one-size item.',
  })
  @IsOptional()
  @JsonField()
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];
}
