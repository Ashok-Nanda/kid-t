import { Module } from '@nestjs/common';
import { CryptoModule } from './common/crypto';
import { DevLoggerModule } from './common/logger';
import { PrismaModule } from './common/prisma';
import { RedisModule } from './common/redis';
import { AdminModule } from './modules/admin';
import { AssistantModule } from './modules/assistant';
import { AuditModule } from './modules/audit';
import { AuthModule } from './modules/auth';
import { DeveloperModule } from './modules/developer';
import { DirectRidesModule } from './modules/direct-rides';
import { HealthModule } from './modules/health';
import { IncidentsModule } from './modules/incidents';
import { MobileJourneyModule } from './modules/mobile-journeys';
import { NotificationsModule } from './modules/notifications';
import { OperationsModule } from './modules/operations';
import { RecurringRidesModule } from './modules/recurring-rides';
import { ReferralsModule } from './modules/referrals';
import { SubscriptionsModule } from './modules/subscriptions';
import { SupportModule } from './modules/support';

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
    SubscriptionsModule,
    SupportModule,
  ],
})
export class AppModule {}
