import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MessageDocument = Message & Document;

export type MessageRole = 'user' | 'assistant';

export interface Citation {
  chunkId: string;
  text: string;
  score: number;
  pageNumber?: number;
}

@Schema({ collection: 'messages', timestamps: true })
export class Message {
  @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true, index: true })
  conversationId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  })
  role: MessageRole;

  @Prop({ required: true })
  content: string;

  @Prop({
    type: [
      {
        chunkId: { type: String },
        text: { type: String },
        score: { type: Number },
        pageNumber: { type: Number },
      },
    ],
    default: [],
  })
  citations: Citation[];

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
MessageSchema.index({ conversationId: 1, createdAt: 1 });
