import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer } from 'kafkajs';

import { KafkaService, TOPICS } from '../../shared/kafka/kafka.service';
import {
  IngestionService,
  UploadedPayload,
  ChunkedPayload,
  EmbeddedPayload,
} from './ingestion.service';

const EMBEDDING_MAX_RETRIES = 3;
const EMBEDDING_BASE_DELAY_MS = 1000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  baseDelayMs: number,
  logger: Logger,
  label: string,
): Promise<T> {
  let lastError: Error | undefined;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err as Error;
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt); // 1s, 2s, 4s
        logger.warn(
          `${label} attempt ${attempt + 1}/${maxRetries} failed: ${lastError.message}. Retrying in ${delay}ms…`,
        );
        await sleep(delay);
      }
    }
  }
  throw lastError;
}

@Injectable()
export class IngestionConsumer implements OnModuleInit {
  private readonly logger = new Logger(IngestionConsumer.name);

  private uploadedConsumer: Consumer;
  private chunkedConsumer: Consumer;
  private embeddedConsumer: Consumer;

  private readonly groupPrefix: string;

  constructor(
    private readonly kafkaService: KafkaService,
    private readonly ingestionService: IngestionService,
    cfg: ConfigService,
  ) {
    this.groupPrefix = cfg.get('KAFKA_GROUP_ID', 'documind-consumer-group');
  }

  async onModuleInit(): Promise<void> {
    await this.startUploadedConsumer();
    await this.startChunkedConsumer();
    await this.startEmbeddedConsumer();
  }

  // ── Consumer 1: document.uploaded → parse ───────────────────────────────

  private async startUploadedConsumer(): Promise<void> {
    this.uploadedConsumer = this.kafkaService.createConsumer(
      `${this.groupPrefix}-uploaded`,
    );

    await this.uploadedConsumer.connect();
    await this.uploadedConsumer.subscribe({
      topic: TOPICS.DOCUMENT_UPLOADED,
      fromBeginning: false,
    });

    await this.uploadedConsumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value?.toString();
        if (!raw) return;

        let payload: UploadedPayload;
        try {
          payload = JSON.parse(raw) as UploadedPayload;
        } catch (err) {
          this.logger.error(`Failed to parse ${TOPICS.DOCUMENT_UPLOADED} message: ${raw}`);
          return;
        }

        try {
          await this.ingestionService.processUploadedDocument(payload);
        } catch (err) {
          this.logger.error(
            `Unhandled error in uploadedConsumer for document ${payload.documentId}: ${(err as Error).message}`,
            (err as Error).stack,
          );
          await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
            documentId: payload.documentId,
            userId: payload.userId,
            reason: (err as Error).message,
          });
        }
      },
    });

    this.logger.log(`Subscribed to ${TOPICS.DOCUMENT_UPLOADED}`);
  }

  // ── Consumer 2: document.chunked → embed ────────────────────────────────

  private async startChunkedConsumer(): Promise<void> {
    this.chunkedConsumer = this.kafkaService.createConsumer(
      `${this.groupPrefix}-chunked`,
    );

    await this.chunkedConsumer.connect();
    await this.chunkedConsumer.subscribe({
      topic: TOPICS.DOCUMENT_CHUNKED,
      fromBeginning: false,
    });

    await this.chunkedConsumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value?.toString();
        if (!raw) return;

        let payload: ChunkedPayload;
        try {
          payload = JSON.parse(raw) as ChunkedPayload;
        } catch (err) {
          this.logger.error(`Failed to parse ${TOPICS.DOCUMENT_CHUNKED} message: ${raw}`);
          return;
        }

        try {
          // Embedding step uses retry logic (up to 3 retries with exponential backoff)
          await withExponentialBackoff(
            () => this.ingestionService.processChunkedDocument(payload),
            EMBEDDING_MAX_RETRIES,
            EMBEDDING_BASE_DELAY_MS,
            this.logger,
            `processChunkedDocument(${payload.documentId})`,
          );
        } catch (err) {
          this.logger.error(
            `All retries exhausted for chunkedConsumer document ${payload.documentId}: ${(err as Error).message}`,
            (err as Error).stack,
          );
          await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
            documentId: payload.documentId,
            userId: payload.userId,
            reason: (err as Error).message,
          });
        }
      },
    });

    this.logger.log(`Subscribed to ${TOPICS.DOCUMENT_CHUNKED}`);
  }

  // ── Consumer 3: document.embedded → index ───────────────────────────────

  private async startEmbeddedConsumer(): Promise<void> {
    this.embeddedConsumer = this.kafkaService.createConsumer(
      `${this.groupPrefix}-embedded`,
    );

    await this.embeddedConsumer.connect();
    await this.embeddedConsumer.subscribe({
      topic: TOPICS.DOCUMENT_EMBEDDED,
      fromBeginning: false,
    });

    await this.embeddedConsumer.run({
      eachMessage: async ({ message }) => {
        const raw = message.value?.toString();
        if (!raw) return;

        let payload: EmbeddedPayload;
        try {
          payload = JSON.parse(raw) as EmbeddedPayload;
        } catch (err) {
          this.logger.error(`Failed to parse ${TOPICS.DOCUMENT_EMBEDDED} message: ${raw}`);
          return;
        }

        try {
          await this.ingestionService.processEmbeddedDocument(payload);
        } catch (err) {
          this.logger.error(
            `Unhandled error in embeddedConsumer for document ${payload.documentId}: ${(err as Error).message}`,
            (err as Error).stack,
          );
          await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
            documentId: payload.documentId,
            userId: payload.userId,
            reason: (err as Error).message,
          });
        }
      },
    });

    this.logger.log(`Subscribed to ${TOPICS.DOCUMENT_EMBEDDED}`);
  }
}
