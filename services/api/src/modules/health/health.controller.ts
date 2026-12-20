import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Service liveness check' })
  check() {
    return {
      status: 'ok',
      service: 'kid-t-api',
      timestamp: new Date().toISOString(),
    };
  }
}
