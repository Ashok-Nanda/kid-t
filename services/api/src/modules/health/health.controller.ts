import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RedisCacheService } from '../../common/redis/redis-cache.service';

@ApiTags('health')
@Controller()
export class ApiRootController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisCacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'API root status & endpoint discovery' })
  async status() {
    let database: 'connected' | 'disconnected' = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }
    const redisOk = await this.redis.ping();
    return {
      status: 'ok',
      service: 'kid-t-api',
      version: '0.1.0',
      database,
      redis: redisOk ? 'connected' : 'disconnected',
      endpoints: {
        health: '/api/v1/health',
        docs: '/api/docs',
        authSessions: '/api/v1/auth/sessions',
        driverRoutes: '/api/v1/driver/routes',
      },
      timestamp: new Date().toISOString(),
    };
  }
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisCacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Service liveness, database & Redis readiness check' })
  async check() {
    let database: 'connected' | 'disconnected' = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }
    const redisOk = await this.redis.ping();
    return {
      status: 'ok',
      service: 'kid-t-api',
      database,
      redis: redisOk ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    };
  }
}
