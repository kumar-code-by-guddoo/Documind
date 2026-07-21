import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Chunk, ChunkSchema } from './schemas/chunk.schema';
import { VectorService } from './vector.service';
import { EmbeddingsModule } from '../embeddings/embeddings.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Chunk.name, schema: ChunkSchema }]),
    EmbeddingsModule,
  ],
  providers: [VectorService],
  exports: [VectorService],
})
export class VectorModule {}
