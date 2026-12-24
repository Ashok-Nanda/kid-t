import { Module } from '@nestjs/common';
import { CryptoModule } from './common/crypto/crypto.module';
import { DevLoggerModule } from './common/logger/dev-logger.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { RedisModule } from './common/redis/redis.module';
import { AdminModule } from './modules/admin/admin.module';
import { AssistantModule } from './modules/assistant/assistant.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { DeveloperModule } from './modules/developer/developer.module';
import { HealthModule } from './modules/health/health.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { MobileJourneyModule } from './modules/journeys/mobile-journey.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OperationsModule } from './modules/operations/operations.module';
import { RecurringRidesModule } from './modules/recurring/recurring-rides.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { DirectRidesModule } from './modules/rides/direct-rides.module';
import { SupportModule } from './modules/support/support.module';

@Module({
  imports: [
    DevLoggerModule,
    RedisModule,
    CryptoModule,
    PrismaModule,
    AuditModule,
    HealthModule,
    AuthModule,
    AdminModule,
    AssistantModule,
    DeveloperModule,
    OperationsModule,
    MobileJourneyModule,
    IncidentsModule,
    NotificationsModule,
    DirectRidesModule,
    ReferralsModule,
    RecurringRidesModule,
    SupportModule,
  ],
})
export class AppModule {}
