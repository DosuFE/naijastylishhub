import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class ConfirmPhoneOtpDto {
  @ApiProperty({
    example: '482910',
    description: 'Six-digit phone verification code',
  })
  @IsString()
  @Matches(/^\d{6}$/, {
    message: 'Verification code must be exactly 6 digits',
  })
  code: string;
}
