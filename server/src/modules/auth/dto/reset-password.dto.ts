import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import {
  PASSWORD_COMPLEXITY_MESSAGE,
  PASSWORD_COMPLEXITY_REGEX,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../constants/password.constant';

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Single-use password reset token from the email link',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(128)
  token: string;

  @ApiProperty({
    example: 'NewPassword456!',
    description:
      'At least 8 characters, including an uppercase letter, a lowercase letter and a digit.',
  })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxLength(PASSWORD_MAX_LENGTH)
  @Matches(PASSWORD_COMPLEXITY_REGEX, {
    message: PASSWORD_COMPLEXITY_MESSAGE,
  })
  newPassword: string;
}
