import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { createHash } from 'crypto';
import { VectorService, RetrievedChunk } from '../vector/vector.service';
import { RedisService } from '../../shared/redis/redis.service';

export type RagChunk =
  | { type: 'token'; content: string }
  | { type: 'citation'; chunk: { text: string; pageNumber?: number; score: number; documentId: string } }
  | { type: 'done'; messageId: string }
  | { type: 'error'; message: string };

export interface RagQueryParams {
  question: string;
  conversationId: string;
  userId: string;
  documentIds: string[];
  history: { role: 'user' | 'assistant'; content: string }[];
}

@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);
  private readonly model: string;
  private readonly maxTokens: number;

  constructor(
    private readonly vectorService: VectorService,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    @Inject('ANTHROPIC_CLIENT') private readonly anthropic: Anthropic,
  ) {
    this.model = this.configService.get<string>('CLAUDE_MODEL', 'claude-sonnet-4-6');
    this.maxTokens = this.configService.get<number>('CLAUDE_MAX_TOKENS', 2048);
  }

  async *query(params: RagQueryParams): AsyncIterable<RagChunk> {
    const { question, conversationId, userId, documentIds, history } = params;

    // 1. Build cache key from question + sorted documentIds + last 2 history turns
    const lastTwoTurns = history.slice(-2);
    const cacheInput =
      question +
      documentIds.sort().join(',') +
      lastTwoTurns.map((h) => `${h.role}:${h.content}`).join('|');
    const llmKey = this.redisService.llmKey(cacheInput);

    // 2. Check Redis LLM cache
    const cached = await this.redisService.client.get(llmKey);
    if (cached) {
      this.logger.debug(`LLM cache hit for key ${llmKey}`);
      // Yield cached tokens character by character (simulate streaming)
      for (const char of cached) {
        yield { type: 'token', content: char };
      }
      yield { type: 'done', messageId: createHash('sha256').update(llmKey + Date.now()).digest('hex').slice(0, 24) };
      return;
    }

    // 3. Vector search
    let chunks: RetrievedChunk[] = [];
    try {
      chunks = await this.vectorService.search(question, userId, documentIds);
    } catch (err) {
      this.logger.error('Vector search failed', err);
      yield { type: 'error', message: (err as Error).message };
      return;
    }

    // 4. Yield each retrieved chunk as a citation immediately
    for (const chunk of chunks) {
      yield {
        type: 'citation',
        chunk: {
          text: chunk.text,
          pageNumber: chunk.pageNumber,
          score: chunk.score,
          documentId: String(chunk.documentId),
        },
      };
    }

    // 5. Build system prompt
    const contextLines = chunks
      .map((c, i) => {
        const page = c.pageNumber != null ? ` (Page ${c.pageNumber})` : '';
        return `[${i + 1}]${page}: ${c.text}`;
      })
      .join('\n');

    const systemPrompt = `You are DocuMind, an expert at answering questions based on provided document excerpts.

Rules:
- Answer only from the provided context. If the answer is not in the context, say so clearly.
- Cite sources using [1], [2] notation matching the chunk order provided.
- Be concise and precise.

Context:
${contextLines}`;

    // 6. Build messages from history (last 6 turns max) + current question
    const recentHistory = history.slice(-6);
    const messages: Anthropic.MessageParam[] = [
      ...recentHistory.map((h) => ({
        role: h.role as 'user' | 'assistant',
        content: h.content,
      })),
      { role: 'user' as const, content: question },
    ];

    // 7. Stream from Anthropic
    let fullResponse = '';
    try {
      const stream = this.anthropic.messages.stream({
        model: this.model,
        max_tokens: this.maxTokens,
        system: systemPrompt,
        messages,
      });

      // 8. Yield each token as it streams
      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          const text = event.delta.text;
          fullResponse += text;
          yield { type: 'token', content: text };
        }
      }

      // 9. Store in Redis LLM cache, yield done
      const llmTTL = this.configService.get<number>('REDIS_LLM_TTL', 3600);
      await this.redisService.client.setex(llmKey, llmTTL, fullResponse);

      const messageId = createHash('sha256')
        .update(conversationId + Date.now())
        .digest('hex')
        .slice(0, 24);

      yield { type: 'done', messageId };
    } catch (err) {
      this.logger.error('Anthropic streaming failed', err);
      // 10. On error yield error chunk
      yield { type: 'error', message: (err as Error).message };
    }
  }
}
