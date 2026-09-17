import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class VerifyEmailQueryDto {
  @ApiProperty({ description: 'Single-use email verification token' })
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  @MaxLength(128)
  token: string;
}
