import { Injectable, Logger } from '@nestjs/common';
import { StorageService } from '../services/storage.service';
import { S3Service } from '../s3/s3.service';
import { UploadResult, DeleteResult, HealthCheckResult } from './interfaces/file.interface';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly storageService: StorageService,
    private readonly s3Service: S3Service,
  ) {}

  uploadFile(filePath: string, buffer: Buffer): UploadResult {
    this.storageService.saveFile(filePath, buffer);

    this.logger.log(`File saved locally: ${filePath}`);

    this.s3Service.uploadFile(filePath, buffer).catch((err) => {
      this.logger.error(`S3 sync failed for ${filePath}:`, err);
    });

    return {
      path: filePath,
      size: buffer.length,
      uploadedAt: new Date().toISOString(),
    };
  }

  async uploadFileStream(filePath: string, readableStream: NodeJS.ReadableStream): Promise<UploadResult> {
    await this.storageService.saveFileStream(filePath, readableStream);

    this.logger.log(`File stream saved locally: ${filePath}`);

    return {
      path: filePath,
      size: 0,
      uploadedAt: new Date().toISOString(),
    };
  }

  deleteFile(filePath: string): DeleteResult {
    this.storageService.deleteFile(filePath);

    this.logger.log(`File deleted locally: ${filePath}`);

    this.s3Service.deleteFile(filePath).catch((err) => {
      this.logger.error(`S3 delete failed for ${filePath}:`, err);
    });

    return {
      path: filePath,
      deletedAt: new Date().toISOString(),
    };
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const localStorageAvailable = this.storageService.fileExists('.') ?? false;
    const s3Available = await this.s3Service.health().catch(() => false);

    const status =
      localStorageAvailable && s3Available ? 'ok' : localStorageAvailable || s3Available ? 'degraded' : 'error';

    return {
      status,
      timestamp: new Date().toISOString(),
      localStorage: {
        available: localStorageAvailable,
        path: `${process.env.HOME}/neoon-v1/resources`,
      },
      s3: {
        available: s3Available,
        bucket: process.env.AWS_S3_BUCKET || 'driver-files-neoon-qbcore-v1',
      },
    };
  }

  listFiles(dirPath?: string) {
    return this.storageService.listFiles(dirPath);
  }

  getFileMetadata(filePath: string) {
    return this.storageService.getFileMetadata(filePath);
  }

  createReadStream(filePath: string) {
    return this.storageService.createReadStream(filePath);
  }
}
