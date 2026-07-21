import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Conversation, ConversationDocument } from './schemas/conversation.schema';
import { Message, MessageDocument } from './schemas/message.schema';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CitationDto } from './dto/citation.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  async createConversation(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<ConversationDocument> {
    const conversation = new this.conversationModel({
      userId,
      title: dto.title,
      documentIds: dto.documentIds.map((id) => new Types.ObjectId(id)),
    });
    return conversation.save();
  }

  async getConversations(userId: string): Promise<ConversationDocument[]> {
    return this.conversationModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .exec();
  }

  async getMessages(
    userId: string,
    conversationId: string,
    page: number,
    limit: number,
  ): Promise<MessageDocument[]> {
    // Verify ownership first
    await this.verifyOwnership(userId, conversationId);

    const skip = (page - 1) * limit;
    return this.messageModel
      .find({ conversationId: new Types.ObjectId(conversationId) })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .exec();
  }

  async addMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    citations: CitationDto[],
  ): Promise<MessageDocument> {
    const message = new this.messageModel({
      conversationId: new Types.ObjectId(conversationId),
      role,
      content,
      citations,
    });
    return message.save();
  }

  async getHistory(
    conversationId: string,
    limit: number,
  ): Promise<{ role: 'user' | 'assistant'; content: string }[]> {
    const messages = await this.messageModel
      .find({ conversationId: new Types.ObjectId(conversationId) })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();

    // Reverse to chronological order
    return messages
      .reverse()
      .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));
  }

  async verifyOwnership(
    userId: string,
    conversationId: string,
  ): Promise<ConversationDocument> {
    let objectId: Types.ObjectId;
    try {
      objectId = new Types.ObjectId(conversationId);
    } catch {
      throw new NotFoundException('Conversation not found');
    }

    const conversation = await this.conversationModel
      .findOne({ _id: objectId, userId })
      .exec();

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    return conversation;
  }

  // Legacy methods kept for backward compatibility
  async findConversationsByUser(userId: string): Promise<ConversationDocument[]> {
    return this.getConversations(userId);
  }

  async findMessagesByConversation(
    conversationId: string,
    limit = 50,
    skip = 0,
  ): Promise<MessageDocument[]> {
    return this.messageModel
      .find({ conversationId: new Types.ObjectId(conversationId) })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .exec();
  }
}
