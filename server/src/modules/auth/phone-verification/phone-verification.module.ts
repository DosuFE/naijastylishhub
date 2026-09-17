import { forwardRef, Module } from '@nestjs/common';

import { AuditModule } from '../../audit/audit.module';
import { NotificationsModule } from '../../notifications/notifications.module';
import { UsersModule } from '../../users/users.module';
import { PhoneVerificationService } from './phone-verification.service';

@Module({
  imports: [AuditModule, NotificationsModule, forwardRef(() => UsersModule)],
  providers: [PhoneVerificationService],
  exports: [PhoneVerificationService],
})
export class PhoneVerificationModule {}
