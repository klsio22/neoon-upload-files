import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';

@Injectable()
export class StorageService {
  private basePath: string;
  private allowedExtensions: string[];
  private maxFileSize: number;

  constructor(private configService: ConfigService) {
    this.basePath = this.configService.get<string>('STORAGE_PATH', `${process.env.HOME}/neoon-v1/resources`);
    this.allowedExtensions = this.configService.get<string[]>('ALLOWED_EXTENSIONS', [
      'lua',
      'json',
      'txt',
      'md',
      'png',
      'jpg',
      'jpeg',
      'gif',
      'ogg',
      'wav',
      'mp3',
    ]);
    this.maxFileSize = this.configService.get<number>('MAX_FILE_SIZE', 524288000);
  }

  private validateAndResolvePath(filePath: string): string {
    const normalizedPath = path.normalize(filePath);
    const resolvedPath = path.resolve(this.basePath, normalizedPath);

    if (!resolvedPath.startsWith(this.basePath)) {
      throw new BadRequestException('Path traversal not allowed');
    }

    return resolvedPath;
  }

  private validateExtension(filePath: string): void {
    const ext = path.extname(filePath).toLowerCase().slice(1);
    if (ext && !this.allowedExtensions.includes(ext)) {
      throw new BadRequestException(`File extension "${ext}" is not allowed`);
    }
  }

  listFiles(dirPath?: string) {
    try {
      const resolvedPath = this.validateAndResolvePath(dirPath || '.');
      const entries = fs.readdirSync(resolvedPath, { withFileTypes: true });

      return entries.map((entry) => ({
        name: entry.name,
        isDirectory: entry.isDirectory(),
        type: entry.isDirectory() ? 'directory' : 'file',
      }));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new BadRequestException('Directory not found');
      }
      throw error;
    }
  }

  getFileMetadata(filePath: string) {
    try {
      const resolvedPath = this.validateAndResolvePath(filePath);
      const stats = fs.statSync(resolvedPath);

      return {
        path: filePath,
        size: stats.size,
        mtime: stats.mtimeMs,
        isDirectory: stats.isDirectory(),
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new BadRequestException('File not found');
      }
      throw error;
    }
  }

  saveFile(filePath: string, buffer: Buffer): string {
    this.validateExtension(filePath);

    if (buffer.length > this.maxFileSize) {
      throw new BadRequestException('File size exceeds maximum allowed');
    }

    try {
      const resolvedPath = this.validateAndResolvePath(filePath);
      const dir = path.dirname(resolvedPath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(resolvedPath, buffer);
      return resolvedPath;
    } catch {
      throw new InternalServerErrorException('Failed to save file');
    }
  }

  async saveFileStream(filePath: string, readableStream: NodeJS.ReadableStream): Promise<string> {
    this.validateExtension(filePath);

    try {
      const resolvedPath = this.validateAndResolvePath(filePath);
      const dir = path.dirname(resolvedPath);

      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const writeStream = createWriteStream(resolvedPath);
      await pipeline(readableStream, writeStream);

      return resolvedPath;
    } catch {
      throw new InternalServerErrorException('Failed to save file stream');
    }
  }

  createReadStream(filePath: string) {
    const resolvedPath = this.validateAndResolvePath(filePath);

    if (!fs.existsSync(resolvedPath)) {
      throw new BadRequestException('File not found');
    }

    return createReadStream(resolvedPath);
  }

  deleteFile(filePath: string): void {
    try {
      const resolvedPath = this.validateAndResolvePath(filePath);

      if (!fs.existsSync(resolvedPath)) {
        throw new BadRequestException('File not found');
      }

      fs.unlinkSync(resolvedPath);
    } catch (error) {
      if (error instanceof BadRequestException || (error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new BadRequestException('File not found');
      }
      throw error;
    }
  }

  fileExists(filePath: string): boolean {
    try {
      const resolvedPath = this.validateAndResolvePath(filePath);
      return fs.existsSync(resolvedPath);
    } catch {
      return false;
    }
  }
}
