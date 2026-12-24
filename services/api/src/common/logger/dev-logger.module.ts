import { Global, Module } from '@nestjs/common';
import { DevLoggerService } from './dev-logger.service';

@Global()
@Module({
  providers: [DevLoggerService],
  exports: [DevLoggerService],
})
export class DevLoggerModule {}
