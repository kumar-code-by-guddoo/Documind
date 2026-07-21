import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ConversationDocument = Conversation & Document;

@Schema({ collection: 'conversations', timestamps: true })
export class Conversation {
  @Prop({ required: true })
  userId: string;

  @Prop({ type: [Types.ObjectId], ref: 'DocRecord', default: [] })
  documentIds: Types.ObjectId[];

  @Prop({ required: true })
  title: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ userId: 1, createdAt: -1 });
