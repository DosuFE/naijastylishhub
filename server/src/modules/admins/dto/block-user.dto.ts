import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class BlockUserDto {
  @ApiPropertyOptional({
    example: 'Repeated policy violations',
    description: 'Optional reason stored on the user record',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}
