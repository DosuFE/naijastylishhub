import { ApiPropertyOptional } from '@nestjs/swagger';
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

export class UpdateAddressDto {
  @ApiPropertyOptional({ example: 'Office' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  label?: string;

  @ApiPropertyOptional({ enum: AddressType })
  @IsOptional()
  @IsEnum(AddressType)
  type?: AddressType;

  @ApiPropertyOptional({ example: 'Ada Okafor' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recipientName?: string;

  @ApiPropertyOptional({ example: '08031234567' })
  @IsOptional()
  @IsString()
  @Matches(NIGERIAN_PHONE_REGEX, {
    message: 'Please provide a valid Nigerian phone number',
  })
  phone?: string;

  @ApiPropertyOptional({ example: '08031234568' })
  @IsOptional()
  @IsString()
  @Matches(NIGERIAN_PHONE_REGEX, {
    message: 'Please provide a valid Nigerian phone number',
  })
  alternatePhone?: string;

  @ApiPropertyOptional({ example: '12 Admiralty Way' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  addressLine1?: string;

  @ApiPropertyOptional({ example: 'Flat 3B' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'Lekki' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'Lagos' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @ValidateIf((dto: UpdateAddressDto) => {
    if (dto.state === undefined) {
      return false;
    }

    return (dto.country ?? DEFAULT_COUNTRY) === DEFAULT_COUNTRY;
  })
  @IsIn([...NIGERIAN_STATES], {
    message: 'state must be a valid Nigerian state',
  })
  state?: string;

  @ApiPropertyOptional({ example: '101245' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional({ example: DEFAULT_COUNTRY })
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

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isDefault?: boolean;
}
