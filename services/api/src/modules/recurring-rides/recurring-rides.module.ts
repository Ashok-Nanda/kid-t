import { Module } from '@nestjs/common';
import { RecurringRidesController } from './recurring-rides.controller';
import { RecurringRidesService } from './recurring-rides.service';

@Module({
  controllers: [RecurringRidesController],
  providers: [RecurringRidesService],
  exports: [RecurringRidesService],
})
export class RecurringRidesModule {}
