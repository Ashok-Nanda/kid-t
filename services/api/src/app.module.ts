import { Module } from '@nestjs/common';
import { CryptoModule } from './common/crypto/crypto.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { AdminModule } from './modules/admin/admin.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { MobileJourneyModule } from './modules/journeys/mobile-journey.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OperationsModule } from './modules/operations/operations.module';
import { RecurringRidesModule } from './modules/recurring/recurring-rides.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { DirectRidesModule } from './modules/rides/direct-rides.module';

@Module({
  imports: [
    CryptoModule,
    PrismaModule,
    AuditModule,
    HealthModule,
    AuthModule,
    AdminModule,
    OperationsModule,
    MobileJourneyModule,
    IncidentsModule,
    NotificationsModule,
    DirectRidesModule,
    ReferralsModule,
    RecurringRidesModule,
  ],
})
export class AppModule {}
