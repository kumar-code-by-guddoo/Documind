import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RedisService } from '../../shared/redis/redis.service';

@ApiTags('Health')
@Controller()
export class HealthController {
  constructor(
    @InjectConnection() private readonly mongoConnection: Connection,
    private readonly redisService: RedisService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Check service health' })
  async health() {
    const mongoStatus = this.mongoConnection.readyState === 1 ? 'up' : 'down';

    let redisStatus: 'up' | 'down' = 'down';
    try {
      await this.redisService.client.ping();
      redisStatus = 'up';
    } catch {}

    const allUp = mongoStatus === 'up' && redisStatus === 'up';

    return {
      status: allUp ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: { mongodb: mongoStatus, redis: redisStatus },
    };
  }
}
