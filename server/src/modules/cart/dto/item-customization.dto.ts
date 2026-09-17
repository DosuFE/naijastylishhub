import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MAX_EMBROIDERY_TEXT_LENGTH,
  MAX_FABRIC_CHOICE_LENGTH,
  MAX_REFERENCE_IMAGE_URL_LENGTH,
  MAX_REFERENCE_IMAGE_URLS,
  MAX_STYLE_NOTES_LENGTH,
} from '../constants/cart.constants';

export class BodyMeasurementsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  chest?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  waist?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  hips?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  shoulder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  sleeveLength?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  neck?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  topLength?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  trouserLength?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  thigh?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  ankle?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  bust?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  underBust?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(200)
  dressLength?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(300)
  height?: number;
}

export class ItemCustomizationDto {
  @ApiPropertyOptional({ type: BodyMeasurementsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BodyMeasurementsDto)
  measurements?: BodyMeasurementsDto;

  @ApiPropertyOptional({ maxLength: MAX_FABRIC_CHOICE_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_FABRIC_CHOICE_LENGTH)
  fabricChoice?: string;

  @ApiPropertyOptional({ maxLength: MAX_EMBROIDERY_TEXT_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_EMBROIDERY_TEXT_LENGTH)
  embroideryText?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  embroideryColor?: string;

  @ApiPropertyOptional({ maxLength: MAX_STYLE_NOTES_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_STYLE_NOTES_LENGTH)
  styleNotes?: string;

  @ApiPropertyOptional({ type: [String], maxItems: MAX_REFERENCE_IMAGE_URLS })
  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  @MaxLength(MAX_REFERENCE_IMAGE_URL_LENGTH, { each: true })
  referenceImageUrls?: string[];
}
