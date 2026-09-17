import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

import { NIGERIAN_PHONE_REGEX } from '../../../common/constants/nigeria.constant';
import { UserGender } from '../../../common/enums/user.enum';

@ValidatorConstraint({ name: 'isPastDateString', async: false })
class IsPastDateStringConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    if (typeof value !== 'string' || !value.trim()) {
      return false;
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return parsed.getTime() < today.getTime();
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a valid date in the past`;
  }
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Chidinma' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Okafor' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: '08031234567' })
  @IsOptional()
  @IsString()
  @Matches(NIGERIAN_PHONE_REGEX, {
    message: 'Please provide a valid Nigerian phone number',
  })
  phone?: string;

  @ApiPropertyOptional({ enum: UserGender })
  @IsOptional()
  @IsEnum(UserGender)
  gender?: UserGender;

  @ApiPropertyOptional({ example: '1995-06-15' })
  @IsOptional()
  @IsDateString({ strict: true })
  @Validate(IsPastDateStringConstraint)
  dateOfBirth?: string;

  @ApiPropertyOptional({
    example:
      'users/11111111-1111-1111-1111-111111111111/1723890000-ab12cd34.webp',
    description:
      'Storage publicId returned by POST /uploads/image. Must belong to the authenticated user.',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Matches(/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/, {
    message: 'avatarPublicId must be a plain storage path',
  })
  avatarPublicId?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  acceptsMarketingEmails?: boolean;
}
