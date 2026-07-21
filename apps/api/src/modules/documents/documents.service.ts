import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DocRecord, DocumentDocument } from './schemas/document.schema';
import { StorageService } from '../../shared/storage/storage.service';
import { KafkaService, TOPICS } from '../../shared/kafka/kafka.service';
import { VectorService } from '../vector/vector.service';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectModel(DocRecord.name)
    private readonly documentModel: Model<DocumentDocument>,
    private readonly storageService: StorageService,
    private readonly kafkaService: KafkaService,
    private readonly vectorService: VectorService,
  ) {}

  async upload(
    userId: string,
    file: Express.Multer.File,
  ): Promise<DocumentDocument> {
    // 1. Upload buffer to S3
    const { key: s3Key } = await this.storageService.upload(
      file.buffer,
      file.originalname,
      file.mimetype,
    );

    // 2. Insert MongoDB DocRecord with status 'uploading'
    const doc = await this.documentModel.create({
      userId,
      name: file.originalname,
      mimeType: file.mimetype,
      s3Key,
      status: 'uploading',
    });

    // 3. Emit document.uploaded Kafka event
    await this.kafkaService.publish(TOPICS.DOCUMENT_UPLOADED, {
      documentId: doc._id.toString(),
      userId,
      s3Key,
      mimeType: file.mimetype,
      originalName: file.originalname,
    });

    this.logger.log(
      `Document uploaded: ${doc._id} by user ${userId}`,
    );

    return doc;
  }

  async findAll(userId: string): Promise<DocumentDocument[]> {
    return this.documentModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Kept for backward compatibility (used internally and by other modules)
  async findAllByUser(userId: string): Promise<DocumentDocument[]> {
    return this.findAll(userId);
  }

  async findById(id: string): Promise<DocumentDocument | null> {
    return this.documentModel.findById(id).exec();
  }

  async delete(userId: string, documentId: string): Promise<void> {
    // 1. Verify ownership
    const doc = await this.documentModel.findById(documentId).exec();
    if (!doc) {
      throw new NotFoundException('Document not found');
    }
    if (doc.userId !== userId) {
      throw new ForbiddenException('You do not own this document');
    }

    // 2. Delete S3 object
    await this.storageService.delete(doc.s3Key);

    // 3. Delete chunks via VectorService
    await this.vectorService.deleteByDocument(documentId, userId);

    // 4. Delete MongoDB record
    await this.documentModel.findByIdAndDelete(documentId).exec();

    this.logger.log(`Document deleted: ${documentId} by user ${userId}`);
  }

  async updateStatus(
    documentId: string,
    status: DocRecord['status'],
    extra: Partial<Pick<DocRecord, 'chunkCount' | 'pageCount' | 'errorMessage'>> = {},
  ): Promise<void> {
    await this.documentModel
      .findByIdAndUpdate(documentId, { status, ...extra })
      .exec();
  }
}
