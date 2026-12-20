import { Module } from '@nestjs/common';
import { LocationCacheService } from './location-cache.service';
import { MobileJourneyController } from './mobile-journey.controller';
import { MobileJourneyService } from './mobile-journey.service';

@Module({
  controllers: [MobileJourneyController],
  providers: [LocationCacheService, MobileJourneyService],
  exports: [LocationCacheService, MobileJourneyService],
})
export class MobileJourneyModule {}
