import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document as MongoDocument, Types } from 'mongoose';

export type DocumentDocument = DocRecord & MongoDocument;

export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'error';

@Schema({ collection: 'documents', timestamps: true })
export class DocRecord {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  mimeType: string;

  @Prop({ required: true })
  s3Key: string;

  @Prop({
    type: String,
    enum: ['uploading', 'processing', 'ready', 'error'],
    default: 'uploading',
  })
  status: DocumentStatus;

  @Prop({ default: 0 })
  pageCount: number;

  @Prop({ default: 0 })
  chunkCount: number;

  @Prop({ type: String })
  errorMessage?: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const DocumentSchema = SchemaFactory.createForClass(DocRecord);
DocumentSchema.index({ userId: 1, createdAt: -1 });
