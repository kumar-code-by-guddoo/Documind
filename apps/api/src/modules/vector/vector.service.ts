import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Chunk, ChunkDocument } from './schemas/chunk.schema';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { ConfigService } from '@nestjs/config';

export interface RetrievedChunk {
  text: string;
  documentId: string;
  chunkIndex: number;
  pageNumber?: number;
  score: number;
  metadata: Record<string, unknown>;
}

export interface ChunkInput {
  documentId: string;
  userId: string;
  text: string;
  embedding: number[];
  chunkIndex: number;
  pageNumber?: number;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class VectorService {
  private readonly topK: number;
  private readonly minScore: number;
  private readonly logger = new Logger(VectorService.name);

  constructor(
    @InjectModel(Chunk.name) private chunkModel: Model<ChunkDocument>,
    private embeddings: EmbeddingsService,
    cfg: ConfigService,
  ) {
    this.topK = cfg.get<number>('RAG_TOP_K', 6);
    this.minScore = cfg.get<number>('RAG_MIN_SCORE', 0.7);
  }

  async indexChunks(chunks: ChunkInput[]): Promise<void> {
    await this.chunkModel.insertMany(
      chunks.map((c) => ({
        documentId: new Types.ObjectId(c.documentId),
        userId: c.userId,
        text: c.text,
        embedding: c.embedding,
        chunkIndex: c.chunkIndex,
        pageNumber: c.pageNumber,
        metadata: c.metadata || {},
      })),
    );
    this.logger.log(`Indexed ${chunks.length} chunks for document ${chunks[0]?.documentId}`);
  }

  async search(
    query: string,
    userId: string,
    documentIds?: string[],
  ): Promise<RetrievedChunk[]> {
    const queryEmbedding = await this.embeddings.embed(query);

    // MongoDB Atlas $vectorSearch aggregation
    const pipeline: Record<string, unknown>[] = [
      {
        $vectorSearch: {
          index: 'vector_index',
          path: 'embedding',
          queryVector: queryEmbedding,
          numCandidates: this.topK * 10,
          limit: this.topK,
          filter: {
            userId,
            ...(documentIds?.length && {
              documentId: {
                $in: documentIds.map((id) => new Types.ObjectId(id)),
              },
            }),
          },
        },
      },
      {
        $addFields: { score: { $meta: 'vectorSearchScore' } },
      },
      {
        $match: { score: { $gte: this.minScore } },
      },
      {
        $project: {
          _id: 0,
          text: 1,
          documentId: 1,
          chunkIndex: 1,
          pageNumber: 1,
          score: 1,
          metadata: 1,
        },
      },
    ];

    const results = await this.chunkModel.aggregate(pipeline as any[]);
    return results as RetrievedChunk[];
  }

  async deleteByDocument(documentId: string, userId: string): Promise<void> {
    await this.chunkModel.deleteMany({
      documentId: new Types.ObjectId(documentId),
      userId,
    });
  }
}
