import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';

@Injectable()
export class StorageService {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly logger = new Logger(StorageService.name);

  constructor(private cfg: ConfigService) {
    this.bucket = cfg.getOrThrow('S3_BUCKET');
    this.s3 = new S3Client({
      region: cfg.getOrThrow('S3_REGION'),
      credentials: {
        accessKeyId: cfg.getOrThrow('S3_ACCESS_KEY'),
        secretAccessKey: cfg.getOrThrow('S3_SECRET_KEY'),
      },
      // Only set for local MinIO — omit in production
      ...(cfg.get('S3_ENDPOINT') && {
        endpoint: cfg.get('S3_ENDPOINT'),
        forcePathStyle: true,
      }),
    });
  }

  async upload(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<{ key: string; url: string }> {
    const ext = originalName.split('.').pop();
    const key = `documents/${uuid()}.${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        Metadata: { originalName },
      }),
    );

    const url = await this.getSignedUrl(key);
    this.logger.log(`Uploaded ${originalName} → ${key}`);
    return { key, url };
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn },
    );
  }

  async delete(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async getBuffer(key: string): Promise<Buffer> {
    const res = await this.s3.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    const chunks: Uint8Array[] = [];
    for await (const chunk of res.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
}
