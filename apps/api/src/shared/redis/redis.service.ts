import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { createHash } from 'crypto';

@Injectable()
export class RedisService {
  readonly client: Redis;
  private readonly embedTTL: number;
  private readonly llmTTL: number;

  constructor(cfg: ConfigService) {
    this.client = new Redis(cfg.getOrThrow('REDIS_URL'));
    this.embedTTL = cfg.get<number>('REDIS_EMBED_TTL', 86400);
    this.llmTTL = cfg.get<number>('REDIS_LLM_TTL', 3600);
  }

  // ── Embedding cache ──────────────────────────────────────────────────────

  embedKey(text: string): string {
    return `embed:${createHash('sha256').update(text).digest('hex')}`;
  }

  async getCachedEmbedding(text: string): Promise<number[] | null> {
    const raw = await this.client.get(this.embedKey(text));
    return raw ? (JSON.parse(raw) as number[]) : null;
  }

  async setCachedEmbedding(text: string, vector: number[]): Promise<void> {
    await this.client.setex(this.embedKey(text), this.embedTTL, JSON.stringify(vector));
  }

  // ── LLM response cache ───────────────────────────────────────────────────

  llmKey(prompt: string): string {
    return `llm:${createHash('sha256').update(prompt).digest('hex')}`;
  }

  async getCachedLLM(prompt: string): Promise<string | null> {
    return this.client.get(this.llmKey(prompt));
  }

  async setCachedLLM(prompt: string, response: string): Promise<void> {
    await this.client.setex(this.llmKey(prompt), this.llmTTL, response);
  }

  // ── Rate limiting ────────────────────────────────────────────────────────

  async checkRateLimit(userId: string, windowSecs: number, max: number): Promise<boolean> {
    const key = `rate:${userId}`;
    const current = await this.client.incr(key);
    if (current === 1) await this.client.expire(key, windowSecs);
    return current <= max;
  }
}
