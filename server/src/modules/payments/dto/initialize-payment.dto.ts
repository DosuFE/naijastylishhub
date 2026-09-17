import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class InitializePaymentDto {
  @ApiProperty({ example: 'NSH-4K2P9QXA' })
  @IsString()
  @MinLength(5)
  @MaxLength(20)
  orderNumber: string;
}
