import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

import { CreateProductDraftDto } from '../../products/dto/create-product-draft.dto';

/**
 * Admin-created listings must name the storefront owner explicitly.
 * The authenticated admin is never assigned as sellerId.
 */
export class AdminCreateProductDto extends CreateProductDraftDto {
  @ApiProperty({
    format: 'uuid',
    description:
      'User id of the seller who owns the storefront (maps to product.sellerId).',
  })
  @IsUUID()
  sellerUserId: string;
}
