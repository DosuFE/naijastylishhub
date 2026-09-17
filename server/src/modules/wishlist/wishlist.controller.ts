import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Wishlist')
@Controller({ path: 'wishlist', version: '1' })
export class WishlistController {}
