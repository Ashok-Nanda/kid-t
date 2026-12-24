import { Module } from '@nestjs/common';
import { ApiRootController, HealthController } from './health.controller';

@Module({
  controllers: [ApiRootController, HealthController],
})
export class HealthModule {}
