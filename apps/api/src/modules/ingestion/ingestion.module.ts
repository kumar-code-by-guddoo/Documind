import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { VectorModule } from '../vector/vector.module';
import { DocumentsModule } from '../documents/documents.module';
import { IngestionService } from './ingestion.service';
import { IngestionConsumer } from './ingestion.consumer';
import { ChunkerService } from './chunker.service';

@Module({
  imports: [
    EmbeddingsModule,
    VectorModule,
    DocumentsModule,
  ],
  providers: [
    IngestionService,
    IngestionConsumer,
    ChunkerService,
    {
      provide: 'ANTHROPIC_CLIENT',
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) =>
        new Anthropic({ apiKey: cfg.getOrThrow('ANTHROPIC_API_KEY') }),
    },
  ],
})
export class IngestionModule {}
