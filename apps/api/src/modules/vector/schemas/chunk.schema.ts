import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ChunkDocument = Chunk & Document;

@Schema({ collection: 'chunks', timestamps: true })
export class Chunk {
  @Prop({ type: Types.ObjectId, ref: 'Document', required: true, index: true })
  documentId: Types.ObjectId;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  text: string;

  // Atlas Vector Search index is created separately via Atlas UI or CLI
  // Index name: "vector_index", field: "embedding", dimensions: 1024, similarity: "cosine"
  @Prop({ type: [Number], required: true })
  embedding: number[];

  @Prop({ required: true })
  chunkIndex: number;

  @Prop()
  pageNumber?: number;

  @Prop({ type: Object })
  metadata: Record<string, unknown>;
}

export const ChunkSchema = SchemaFactory.createForClass(Chunk);

// Regular indexes for filtering
ChunkSchema.index({ documentId: 1, chunkIndex: 1 });
ChunkSchema.index({ userId: 1 });
