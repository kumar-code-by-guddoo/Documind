import {
  Body,
  Controller,
  Get,
  Header,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChatService } from './chat.service';
import { RagService } from './rag.service';
import { RedisService } from '../../shared/redis/redis.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { CitationDto } from './dto/citation.dto';

interface AuthRequest {
  user: { userId: string };
}

@Controller()
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly ragService: RagService,
    private readonly redisService: RedisService,
  ) {}

  // POST /api/conversations
  @Post('conversations')
  @UseGuards(JwtAuthGuard)
  async createConversation(
    @Body() dto: CreateConversationDto,
    @Request() req: AuthRequest,
  ) {
    return this.chatService.createConversation(req.user.userId, dto);
  }

  // GET /api/conversations
  @Get('conversations')
  @UseGuards(JwtAuthGuard)
  async getConversations(@Request() req: AuthRequest) {
    return this.chatService.getConversations(req.user.userId);
  }

  // GET /api/conversations/:id/messages
  @Get('conversations/:id/messages')
  @UseGuards(JwtAuthGuard)
  async getMessages(
    @Param('id') id: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Request() req: AuthRequest,
  ) {
    return this.chatService.getMessages(
      req.user.userId,
      id,
      Number(page),
      Number(limit),
    );
  }

  // POST /api/chat/:conversationId/message — SSE streaming
  @Post('chat/:conversationId/message')
  @UseGuards(JwtAuthGuard)
  @Header('Content-Type', 'text/event-stream')
  @Header('Cache-Control', 'no-cache')
  @Header('Connection', 'keep-alive')
  async streamMessage(
    @Param('conversationId') conversationId: string,
    @Body() dto: SendMessageDto,
    @Request() req: AuthRequest,
    @Res() res: Response,
  ): Promise<void> {
    const userId = req.user.userId;

    // 1. Rate limit check
    const allowed = await this.redisService.checkRateLimit(userId, 60, 20);
    if (!allowed) {
      throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }

    // 2. Verify conversation ownership
    const conversation = await this.chatService.verifyOwnership(userId, conversationId);

    // 3. Persist user message immediately
    await this.chatService.addMessage(conversationId, 'user', dto.content, []);

    // 4. Get conversation history
    const history = await this.chatService.getHistory(conversationId, 6);

    // 5. Get document IDs from the conversation
    const documentIds = (conversation.documentIds ?? []).map((id) => String(id));

    const ragParams = {
      question: dto.content,
      conversationId,
      userId,
      documentIds,
      history,
    };

    const collectedCitations: CitationDto[] = [];
    let assistantContent = '';

    try {
      const iterable = this.ragService.query(ragParams);
      for await (const chunk of iterable) {
        if (chunk.type === 'citation') {
          collectedCitations.push({
            chunkId: chunk.chunk.documentId,
            text: chunk.chunk.text,
            score: chunk.chunk.score,
            pageNumber: chunk.chunk.pageNumber,
          });
        } else if (chunk.type === 'token') {
          assistantContent += chunk.content;
        }

        // 6. On done event: persist assistant message + citations
        if (chunk.type === 'done') {
          try {
            await this.chatService.addMessage(
              conversationId,
              'assistant',
              assistantContent,
              collectedCitations,
            );
          } catch (persistErr) {
            const err = persistErr as Error;
            res.write(`data: ${JSON.stringify({ type: 'error', message: 'Failed to persist: ' + err.message })}\n\n`);
          }
        }

        // Emit SSE event
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);

        if (chunk.type === 'done' || chunk.type === 'error') {
          break;
        }
      }
    } catch (err) {
      const error = err as Error;
      res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
    }

    res.end();
  }
}
