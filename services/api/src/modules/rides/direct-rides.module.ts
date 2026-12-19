import { Module } from '@nestjs/common';
import { DirectRidesController } from './direct-rides.controller';
import { DirectRidesService } from './direct-rides.service';

@Module({
  controllers: [DirectRidesController],
  providers: [DirectRidesService],
  exports: [DirectRidesService],
})
export class DirectRidesModule {}
