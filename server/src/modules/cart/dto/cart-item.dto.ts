import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  MAX_CART_ITEM_QUANTITY,
  MAX_CART_NOTE_LENGTH,
} from '../constants/cart.constants';
import { ItemCustomizationDto } from './item-customization.dto';

export class AddCartItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  productId: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  variantId?: string;

  @ApiProperty({ minimum: 1, maximum: MAX_CART_ITEM_QUANTITY })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_CART_ITEM_QUANTITY)
  quantity: number;

  @ApiPropertyOptional({ type: ItemCustomizationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ItemCustomizationDto)
  customization?: ItemCustomizationDto;

  @ApiPropertyOptional({ maxLength: MAX_CART_NOTE_LENGTH })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_CART_NOTE_LENGTH)
  note?: string;
}

export class UpdateCartItemDto {
  @ApiPropertyOptional({ minimum: 1, maximum: MAX_CART_ITEM_QUANTITY })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_CART_ITEM_QUANTITY)
  quantity?: number;

  @ApiPropertyOptional({ type: ItemCustomizationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ItemCustomizationDto)
  customization?: ItemCustomizationDto | null;

  @ApiPropertyOptional({ maxLength: MAX_CART_NOTE_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_CART_NOTE_LENGTH)
  note?: string | null;
}
