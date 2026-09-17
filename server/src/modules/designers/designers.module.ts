import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ProductsModule } from '../products/products.module';
import { DesignersController } from './designers.controller';
import { DesignersPublicService } from './designers-public.service';
import { DesignersService } from './designers.service';
import { Designer } from './entities/designer.entity';
import { StorePlan } from './entities/store-plan.entity';
import { StoreSubscription } from './entities/store-subscription.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Designer, StorePlan, StoreSubscription]),
    forwardRef(() => ProductsModule),
  ],
  controllers: [DesignersController],
  providers: [DesignersService, DesignersPublicService],
  exports: [DesignersService, DesignersPublicService, TypeOrmModule],
})
export class DesignersModule {}
