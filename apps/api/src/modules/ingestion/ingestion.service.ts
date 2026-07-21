import { Injectable, Logger, Inject } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';

import { StorageService } from '../../shared/storage/storage.service';
import { KafkaService, TOPICS } from '../../shared/kafka/kafka.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { VectorService, ChunkInput } from '../vector/vector.service';
import { DocumentsService } from '../documents/documents.service';

import { ChunkerService } from './chunker.service';
import { parsePdf, ParsedPage } from './parsers/pdf.parser';
import { parseDocx } from './parsers/docx.parser';
import { parseImage } from './parsers/image.parser';
import { parseSpreadsheet } from './parsers/spreadsheet.parser';
import { parseText } from './parsers/text.parser';

export interface UploadedPayload {
  documentId: string;
  userId: string;
  s3Key: string;
  mimeType: string;
  originalName: string;
}

export interface ChunkedPayload {
  documentId: string;
  userId: string;
  pages: ParsedPage[];
}

export interface EmbeddedChunk {
  text: string;
  embedding: number[];
  chunkIndex: number;
  pageNumber?: number;
}

export interface EmbeddedPayload {
  documentId: string;
  userId: string;
  chunks: EmbeddedChunk[];
}

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly storageService: StorageService,
    private readonly kafkaService: KafkaService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly vectorService: VectorService,
    private readonly documentsService: DocumentsService,
    private readonly chunkerService: ChunkerService,
    @Inject('ANTHROPIC_CLIENT') private readonly anthropic: Anthropic,
  ) {}

  async processUploadedDocument(payload: UploadedPayload): Promise<void> {
    const { documentId, userId, s3Key, mimeType, originalName } = payload;

    try {
      // 1. Update doc status → 'processing'
      await this.documentsService.updateStatus(documentId, 'processing');

      // 2. Download buffer from S3
      const buffer = await this.storageService.getBuffer(s3Key);

      // 3. Select parser by mimeType
      let pages: ParsedPage[];

      if (mimeType === 'application/pdf') {
        pages = await parsePdf(buffer);
      } else if (
        mimeType ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        mimeType === 'application/msword'
      ) {
        pages = await parseDocx(buffer);
      } else if (mimeType.startsWith('image/')) {
        pages = await parseImage(buffer, mimeType, this.anthropic);
      } else if (
        mimeType === 'text/csv' ||
        mimeType ===
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        mimeType === 'application/vnd.ms-excel'
      ) {
        pages = parseSpreadsheet(buffer);
      } else {
        pages = parseText(buffer);
      }

      this.logger.log(
        `Parsed ${pages.length} pages from document ${documentId} (${originalName})`,
      );

      // 5. Publish DOCUMENT_CHUNKED
      await this.kafkaService.publish<ChunkedPayload>(TOPICS.DOCUMENT_CHUNKED, {
        documentId,
        userId,
        pages,
      });
    } catch (err) {
      this.logger.error(
        `Failed to process uploaded document ${documentId}: ${(err as Error).message}`,
        (err as Error).stack,
      );
      await this.documentsService.updateStatus(documentId, 'error', {
        errorMessage: (err as Error).message,
      });
      await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
        documentId,
        userId,
        reason: (err as Error).message,
      });
    }
  }

  async processChunkedDocument(payload: ChunkedPayload): Promise<void> {
    const { documentId, userId, pages } = payload;

    try {
      // 1. Chunk all pages
      const chunks = this.chunkerService.chunk(pages);
      this.logger.log(
        `Chunked document ${documentId} into ${chunks.length} chunks`,
      );

      // 2. Extract texts
      const texts = chunks.map((c) => c.text);

      // 3. Batch embed
      const embeddings = await this.embeddingsService.embedBatch(texts);

      // 4. Publish DOCUMENT_EMBEDDED
      const embeddedChunks: EmbeddedChunk[] = chunks.map((c, i) => ({
        text: c.text,
        embedding: embeddings[i],
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
      }));

      await this.kafkaService.publish<EmbeddedPayload>(TOPICS.DOCUMENT_EMBEDDED, {
        documentId,
        userId,
        chunks: embeddedChunks,
      });
    } catch (err) {
      this.logger.error(
        `Failed to process chunked document ${documentId}: ${(err as Error).message}`,
        (err as Error).stack,
      );
      await this.documentsService.updateStatus(documentId, 'error', {
        errorMessage: (err as Error).message,
      });
      await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
        documentId,
        userId,
        reason: (err as Error).message,
      });
    }
  }

  async processEmbeddedDocument(payload: EmbeddedPayload): Promise<void> {
    const { documentId, userId, chunks } = payload;

    try {
      // 1. Index chunks into MongoDB via VectorService
      const chunkInputs: ChunkInput[] = chunks.map((c) => ({
        documentId,
        userId,
        text: c.text,
        embedding: c.embedding,
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
      }));

      await this.vectorService.indexChunks(chunkInputs);

      // 2. Update doc status → 'ready' with chunkCount
      const chunkCount = chunks.length;
      await this.documentsService.updateStatus(documentId, 'ready', {
        chunkCount,
      });

      this.logger.log(
        `Document ${documentId} indexed successfully with ${chunkCount} chunks`,
      );

      // 3. Publish DOCUMENT_INDEXED
      await this.kafkaService.publish(TOPICS.DOCUMENT_INDEXED, {
        documentId,
        userId,
        chunkCount,
      });
    } catch (err) {
      this.logger.error(
        `Failed to index embedded document ${documentId}: ${(err as Error).message}`,
        (err as Error).stack,
      );
      await this.documentsService.updateStatus(documentId, 'error', {
        errorMessage: (err as Error).message,
      });
      await this.kafkaService.publish(TOPICS.DOCUMENT_FAILED, {
        documentId,
        userId,
        reason: (err as Error).message,
      });
    }
  }
}
