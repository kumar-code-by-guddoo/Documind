import { Module, Global } from '@nestjs/common';
import { StorageService } from './storage/storage.service';
import { KafkaService } from './kafka/kafka.service';
import { RedisService } from './redis/redis.service';

@Global()
@Module({
  providers: [StorageService, KafkaService, RedisService],
  exports: [StorageService, KafkaService, RedisService],
})
export class SharedModule {}
