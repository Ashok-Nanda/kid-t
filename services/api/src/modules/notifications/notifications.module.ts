import { Global, Module } from '@nestjs/common';
import { FcmPushService } from './fcm-push.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [FcmPushService, NotificationsService],
  exports: [FcmPushService, NotificationsService],
})
export class NotificationsModule {}
