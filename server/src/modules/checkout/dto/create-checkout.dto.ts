import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateCheckoutDto {
  @ApiProperty({
    description: 'Saved delivery address id belonging to the signed-in user',
    format: 'uuid',
  })
  @IsUUID('4')
  addressId: string;
}
