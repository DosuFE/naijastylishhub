import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Brand } from '../brands/entities/brand.entity';
import { CategoriesModule } from '../categories/categories.module';
import { DesignersModule } from '../designers/designers.module';
import { Designer } from '../designers/entities/designer.entity';
import { Category } from '../categories/entities/category.entity';
import { UploadsModule } from '../uploads/uploads.module';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { ProductsController } from './products.controller';
import { ProductListCacheService } from './product-list-cache.service';
import { ProductsService } from './products.service';
import { SellerProductsController } from './seller-products.controller';
import { SellerProductsService } from './seller-products.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductImage,
      ProductVariant,
      Category,
      Brand,
      Designer,
    ]),
    CategoriesModule,
    UploadsModule,
    forwardRef(() => DesignersModule),
  ],
  controllers: [ProductsController, SellerProductsController],
  providers: [ProductsService, SellerProductsService, ProductListCacheService],
  exports: [
    ProductsService,
    SellerProductsService,
    ProductListCacheService,
    TypeOrmModule,
  ],
})
export class ProductsModule {}
