import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, MaxLength } from 'class-validator';

export class DevEmailPreviewQueryDto {
  @ApiProperty({ example: 'cloudmaxdeliveryhub@gmail.com' })
  @IsEmail()
  @MaxLength(255)
  email: string;
}
