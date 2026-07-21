import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { Conversation, ConversationSchema } from './schemas/conversation.schema';
import { Message, MessageSchema } from './schemas/message.schema';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { RagService } from './rag.service';
import { AuthModule } from '../auth/auth.module';
import { VectorModule } from '../vector/vector.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
    ]),
    AuthModule,
    VectorModule,
  ],
  controllers: [ChatController],
  providers: [
    ChatService,
    RagService,
    {
      provide: 'ANTHROPIC_CLIENT',
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) =>
        new Anthropic({ apiKey: cfg.getOrThrow('ANTHROPIC_API_KEY') }),
    },
  ],
  exports: [ChatService],
})
export class ChatModule {}
