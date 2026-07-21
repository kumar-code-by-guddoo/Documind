import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Producer, Admin } from 'kafkajs';

export const TOPICS = {
  DOCUMENT_UPLOADED: 'document.uploaded',
  DOCUMENT_CHUNKED: 'document.chunked',
  DOCUMENT_EMBEDDED: 'document.embedded',
  DOCUMENT_INDEXED: 'document.indexed',
  DOCUMENT_FAILED: 'document.failed',
} as const;

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private readonly kafka: Kafka;
  private readonly producer: Producer;
  private readonly logger = new Logger(KafkaService.name);

  constructor(cfg: ConfigService) {
    this.kafka = new Kafka({
      clientId: cfg.get('KAFKA_CLIENT_ID', 'documind-api'),
      brokers: cfg.getOrThrow<string>('KAFKA_BROKERS').split(','),
      retry: { retries: 5 },
    });
    this.producer = this.kafka.producer();
  }

  async onModuleInit() {
    await this.producer.connect();
    await this.ensureTopics();
    this.logger.log('Kafka producer connected');
  }

  async onModuleDestroy() {
    await this.producer.disconnect();
  }

  async publish<T>(topic: string, payload: T): Promise<void> {
    await this.producer.send({
      topic,
      messages: [{ value: JSON.stringify(payload) }],
    });
  }

  createConsumer(groupId: string) {
    return this.kafka.consumer({ groupId });
  }

  private async ensureTopics() {
    const admin: Admin = this.kafka.admin();
    await admin.connect();
    const existing = await admin.listTopics();
    const needed = Object.values(TOPICS).filter((t) => !existing.includes(t));
    if (needed.length) {
      await admin.createTopics({
        topics: needed.map((topic) => ({
          topic,
          numPartitions: 3,
          replicationFactor: 1,
        })),
      });
      this.logger.log(`Created Kafka topics: ${needed.join(', ')}`);
    }
    await admin.disconnect();
  }
}
