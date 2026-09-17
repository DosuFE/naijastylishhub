import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { PhoneVerificationModule } from '../auth/phone-verification/phone-verification.module';
import { UploadsModule } from '../uploads/uploads.module';
import { Address } from './entities/address.entity';
import { User } from './entities/user.entity';
import { AddressRepository } from './repositories/address.repository';
import { UserRepository } from './repositories/user.repository';
import { AddressesController } from './addresses.controller';
import { AddressesService } from './addresses.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Address]),
    AuditModule,
    UploadsModule,
    forwardRef(() => PhoneVerificationModule),
  ],
  controllers: [UsersController, AddressesController],
  providers: [
    UsersService,
    AddressesService,
    UserRepository,
    AddressRepository,
  ],
  exports: [
    UsersService,
    AddressesService,
    UserRepository,
    AddressRepository,
    TypeOrmModule,
  ],
})
export class UsersModule {}
