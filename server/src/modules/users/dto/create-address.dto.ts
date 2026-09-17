import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import {
  DEFAULT_COUNTRY,
  NIGERIAN_PHONE_REGEX,
  NIGERIAN_STATES,
} from '../../../common/constants/nigeria.constant';
import { AddressType } from '../../../common/enums/user.enum';

export class CreateAddressDto {
  @ApiPropertyOptional({ example: 'Home' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  label?: string;

  @ApiProperty({ enum: AddressType, example: AddressType.SHIPPING })
  @IsEnum(AddressType)
  type: AddressType;

  @ApiProperty({ example: 'Ada Okafor' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName: string;

  @ApiProperty({ example: '08031234567' })
  @IsString()
  @Matches(NIGERIAN_PHONE_REGEX, {
    message: 'Please provide a valid Nigerian phone number',
  })
  phone: string;

  @ApiPropertyOptional({ example: '08031234568' })
  @IsOptional()
  @IsString()
  @Matches(NIGERIAN_PHONE_REGEX, {
    message: 'Please provide a valid Nigerian phone number',
  })
  alternatePhone?: string;

  @ApiProperty({ example: '12 Admiralty Way' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine1: string;

  @ApiPropertyOptional({ example: 'Flat 3B' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @ApiProperty({ example: 'Lekki' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @ApiProperty({ example: 'Lagos' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @ValidateIf(
    (dto: CreateAddressDto) =>
      (dto.country ?? DEFAULT_COUNTRY) === DEFAULT_COUNTRY,
  )
  @IsIn([...NIGERIAN_STATES], {
    message: 'state must be a valid Nigerian state',
  })
  state: string;

  @ApiPropertyOptional({ example: '101245' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional({ example: DEFAULT_COUNTRY, default: DEFAULT_COUNTRY })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @ApiPropertyOptional({ example: 'Opposite the petrol station' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  landmark?: string;

  @ApiPropertyOptional({ example: 'Call on arrival' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  deliveryInstructions?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isDefault?: boolean;
}
