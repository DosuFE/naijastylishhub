import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Notification } from './entities/notification.entity';
import { ConsoleSmsProvider } from './console-sms.provider';
import { EmailPreviewStore } from './email-preview.store';
import { EmailService } from './email.service';
import { ResendEmailProvider } from './resend-email.provider';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { SmsPreviewStore } from './sms-preview.store';
import { SmsService } from './sms.service';

@Module({
  imports: [TypeOrmModule.forFeature([Notification])],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    EmailPreviewStore,
    ResendEmailProvider,
    EmailService,
    SmsPreviewStore,
    ConsoleSmsProvider,
    SmsService,
  ],
  exports: [
    NotificationsService,
    EmailPreviewStore,
    EmailService,
    SmsPreviewStore,
    SmsService,
    TypeOrmModule,
  ],
})
export class NotificationsModule {}
