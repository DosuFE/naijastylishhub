import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ResendVerificationEmailDto {
  @ApiProperty({ example: 'chidinma@example.com' })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
