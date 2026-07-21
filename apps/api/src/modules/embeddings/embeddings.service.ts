import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../shared/redis/redis.service';

interface VoyageResponse {
  data: { embedding: number[] }[];
  usage: { total_tokens: number };
}

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly apiKey: string;
  private readonly model: string;
  private readonly batchSize: number;

  constructor(
    private cfg: ConfigService,
    private redis: RedisService,
  ) {
    this.apiKey = cfg.getOrThrow('VOYAGE_API_KEY');
    this.model = cfg.get('VOYAGE_MODEL', 'voyage-3');
    this.batchSize = cfg.get<number>('VOYAGE_EMBED_BATCH_SIZE', 128);
  }

  async embed(text: string): Promise<number[]> {
    const cached = await this.redis.getCachedEmbedding(text);
    if (cached) return cached;

    const vector = await this.callVoyageApi([text]);
    await this.redis.setCachedEmbedding(text, vector[0]);
    return vector[0];
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    const results: number[][] = new Array(texts.length);
    const missing: { idx: number; text: string }[] = [];

    // Check cache for each text
    await Promise.all(
      texts.map(async (text, idx) => {
        const cached = await this.redis.getCachedEmbedding(text);
        if (cached) {
          results[idx] = cached;
        } else {
          missing.push({ idx, text });
        }
      }),
    );

    if (!missing.length) return results;

    // Batch API calls in chunks
    for (let i = 0; i < missing.length; i += this.batchSize) {
      const batch = missing.slice(i, i + this.batchSize);
      const vectors = await this.callVoyageApi(batch.map((m) => m.text));

      await Promise.all(
        batch.map(async ({ idx, text }, batchIdx) => {
          results[idx] = vectors[batchIdx];
          await this.redis.setCachedEmbedding(text, vectors[batchIdx]);
        }),
      );
    }

    this.logger.log(`Embedded ${texts.length} texts (${missing.length} cache misses)`);
    return results;
  }

  private async callVoyageApi(texts: string[]): Promise<number[][]> {
    const res = await fetch('https://api.voyageai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: texts, model: this.model }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Voyage API error ${res.status}: ${err}`);
    }

    const body: VoyageResponse = await res.json();
    const vectors = body.data.map((d) => d.embedding);

    const EXPECTED_DIMS = 1024;
    for (const vec of vectors) {
      if (vec.length !== EXPECTED_DIMS) {
        throw new Error(`Expected embedding dimension ${EXPECTED_DIMS}, got ${vec.length}`);
      }
    }

    return vectors;
  }
}
