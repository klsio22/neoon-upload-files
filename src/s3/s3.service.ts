import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { fromInstanceMetadata } from '@aws-sdk/credential-providers';
import { Readable } from 'node:stream';

/**
 * S3Service - Gerencia sincronização com AWS S3
 * Usa IAM Roles através de Instance Metadata (sem credenciais hardcoded)
 * Implementa padrão Circuit Breaker para resiliência
 * Usa apenas @aws-sdk/client-s3 com multipart upload manual
 */
@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private circuitBreakerOpen = false;
  private circuitBreakerTimeout: NodeJS.Timeout | null = null;
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private readonly MULTIPART_THRESHOLD = 5 * 1024 * 1024; // 5MB - threshold para multipart
  private readonly PART_SIZE = 5 * 1024 * 1024; // 5MB por parte (mínimo do S3)
  private failureCount = 0;

  constructor(private readonly configService: ConfigService) {
    const region = this.configService.get<string>('aws.region') || 'us-east-1';
    this.bucketName =
      this.configService.get<string>('aws.s3Bucket') ||
      'driver-files-neoon-qbcore-v1';

    // Configuração do S3 Client com IAM Role via Instance Metadata
    this.s3Client = new S3Client({
      region,
      credentials: fromInstanceMetadata({
        // Timeout de 1 segundo para metadata endpoint
        timeout: 1000,
        // Máximo de 3 tentativas
        maxRetries: 3,
      }),
    });

    this.logger.log(`
        S3 Service initialized for bucket: ${this.bucketName} in region: ${region}`);
  }

  /**
   * Upload de arquivo para S3 usando multipart upload manual
   * Para arquivos < 5MB: usa PutObjectCommand (upload simples)
   * Para arquivos >= 5MB: usa multipart upload manual
   */
  async uploadFile(
    key: string,
    fileStreamOrBuffer: NodeJS.ReadableStream | Buffer,
    contentType?: string,
  ): Promise<{ success: boolean; etag?: string; error?: string }> {
    if (this.circuitBreakerOpen) {
      this.logger.warn('Circuit breaker is open, skipping S3 upload');
      return { success: false, error: 'S3 service temporarily unavailable' };
    }

    try {
      let fileBuffer: Buffer;

      // Se já é um Buffer, usa diretamente; caso contrário, converte stream para buffer
      if (Buffer.isBuffer(fileStreamOrBuffer)) {
        fileBuffer = fileStreamOrBuffer;
      } else {
        const chunks: Buffer[] = [];
        const readable = fileStreamOrBuffer as Readable;

        for await (const chunk of readable) {
          if (Buffer.isBuffer(chunk)) {
            chunks.push(chunk);
          } else {
            chunks.push(Buffer.from(chunk as Buffer));
          }
        }

        fileBuffer = Buffer.concat(chunks);
      }

      const fileSize = fileBuffer.length;

      this.logger.debug(`Uploading file ${key} with size ${fileSize} bytes`);

      // Se arquivo for menor que 5MB, usar upload simples
      if (fileSize < this.MULTIPART_THRESHOLD) {
        return await this.simpleUpload(key, fileBuffer, contentType);
      }

      // Usar multipart upload para arquivos grandes
      return await this.multipartUpload(key, fileBuffer, contentType);
    } catch (error) {
      this.handleS3Error(error, 'upload');
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Upload simples para arquivos pequenos (< 5MB)
   * Usa PutObjectCommand do @aws-sdk/client-s3
   */
  private async simpleUpload(
    key: string,
    fileBuffer: Buffer,
    contentType?: string,
  ): Promise<{ success: boolean; etag?: string; error?: string }> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: fileBuffer,
        ContentType: contentType || 'application/octet-stream',
      });

      const result = await this.s3Client.send(command);

      this.resetCircuitBreaker();
      this.logger.log(
        `File uploaded to S3 (simple): ${key} (ETag: ${result.ETag})`,
      );

      return { success: true, etag: result.ETag };
    } catch (error) {
      this.handleS3Error(error, 'simple upload');
      throw error;
    }
  }

  /**
   * Multipart upload manual para arquivos grandes (>= 5MB)
   * Usa comandos nativos do @aws-sdk/client-s3:
   * - CreateMultipartUploadCommand
   * - UploadPartCommand
   * - CompleteMultipartUploadCommand
   * - AbortMultipartUploadCommand (em caso de erro)
   */
  private async multipartUpload(
    key: string,
    fileBuffer: Buffer,
    contentType?: string,
  ): Promise<{ success: boolean; etag?: string; error?: string }> {
    let uploadId: string | undefined;

    try {
      // PASSO 1: Iniciar multipart upload
      const createCommand = new CreateMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: key,
        ContentType: contentType || 'application/octet-stream',
      });

      const createResult = await this.s3Client.send(createCommand);
      uploadId = createResult.UploadId;

      this.logger.debug(`Multipart upload initiated for ${key} with UploadId: ${uploadId}`);

      // PASSO 2: Upload das partes (sequencial para evitar overhead de memória)
      const parts: { ETag: string; PartNumber: number }[] = [];
      const numParts = Math.ceil(fileBuffer.length / this.PART_SIZE);

      for (let partNumber = 1; partNumber <= numParts; partNumber++) {
        const start = (partNumber - 1) * this.PART_SIZE;
        const end = Math.min(start + this.PART_SIZE, fileBuffer.length);
        const partBuffer = fileBuffer.subarray(start, end);

        const uploadPartCommand = new UploadPartCommand({
          Bucket: this.bucketName,
          Key: key,
          UploadId: uploadId,
          PartNumber: partNumber,
          Body: partBuffer,
        });

        const uploadPartResult = await this.s3Client.send(uploadPartCommand);

        parts.push({
          ETag: uploadPartResult.ETag!,
          PartNumber: partNumber,
        });

        const progress = Math.round((partNumber / numParts) * 100);
        this.logger.debug(`Upload progress for ${key}: ${progress}% (Part ${partNumber}/${numParts})`);
      }

      // PASSO 3: Completar multipart upload
      const completeCommand = new CompleteMultipartUploadCommand({
        Bucket: this.bucketName,
        Key: key,
        UploadId: uploadId,
        MultipartUpload: { Parts: parts },
      });

      const completeResult = await this.s3Client.send(completeCommand);

      this.resetCircuitBreaker();
      this.logger.log(`File uploaded to S3 (multipart): ${key} (ETag: ${completeResult.ETag})`);

      return { success: true, etag: completeResult.ETag };
    } catch (error) {
      // Em caso de erro, abortar o multipart upload para limpar partes
      if (uploadId) {
        try {
          await this.s3Client.send(
            new AbortMultipartUploadCommand({
              Bucket: this.bucketName,
              Key: key,
              UploadId: uploadId,
            }),
          );
          this.logger.warn(`Aborted multipart upload for ${key}`);
        } catch (abortError) {
          this.logger.error(
            `Failed to abort multipart upload: ${abortError instanceof Error ? abortError.message : 'Unknown error'}`,
          );
        }
      }

      this.handleS3Error(error, 'multipart upload');
      throw error;
    }
  }

  /**
   * Deleta um arquivo do S3
   */
  async deleteFile(key: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    if (this.circuitBreakerOpen) {
      this.logger.warn('Circuit breaker is open, skipping S3 delete');
      return { success: false, error: 'S3 service temporarily unavailable' };
    }

    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      this.resetCircuitBreaker();
      this.logger.log(`File deleted from S3: ${key}`);

      return { success: true };
    } catch (error) {
      this.handleS3Error(error, 'delete');
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Verifica se um arquivo existe no S3
   */
  async fileExists(key: string): Promise<boolean> {
    if (this.circuitBreakerOpen) {
      return false;
    }

    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);
      return true;
    } catch (error) {
      const err = error as Error & { name?: string };
      if (err.name === 'NotFound') {
        return false;
      }
      this.handleS3Error(err, 'check');
      return false;
    }
  }

  /**
   * Obtém metadados de um arquivo no S3
   */
  async getFileMetadata(key: string): Promise<{
    size?: number;
    lastModified?: Date;
    etag?: string;
    contentType?: string;
  } | null> {
    if (this.circuitBreakerOpen) {
      return null;
    }

    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.s3Client.send(command);

      return {
        size: response.ContentLength,
        lastModified: response.LastModified,
        etag: response.ETag,
        contentType: response.ContentType,
      };
    } catch (error) {
      const err = error as Error & { name?: string };
      if (err.name === 'NotFound') {
        return null;
      }
      this.handleS3Error(err, 'metadata');
      return null;
    }
  }

  /**
   * Health check para verificar conectividade com S3
   */
  async healthCheck(): Promise<{ healthy: boolean; message: string }> {
    if (this.circuitBreakerOpen) {
      return {
        healthy: false,
        message: 'Circuit breaker is open',
      };
    }

    try {
      // Fazer uma operação simples para verificar conectividade
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: '.health-check', // Arquivo que pode não existir, apenas para testar conexão
      });

      await this.s3Client.send(command);

      return { healthy: true, message: 'S3 connection healthy' };
    } catch (error) {
      const err = error as Error & { name?: string };
      // Se o erro for 404, significa que conseguimos conectar
      if (err.name === 'NotFound') {
        return { healthy: true, message: 'S3 connection healthy' };
      }

      return {
        healthy: false,
        message: `S3 connection failed: ${err.message || 'Unknown error'}`,
      };
    }
  }

  /**
   * Alias para health() method - usado pelo FilesService
   */
  async health(): Promise<boolean> {
    const result = await this.healthCheck();
    return result.healthy;
  }

  /**
   * Gerencia o Circuit Breaker Pattern
   */
  private handleS3Error(error: any, operation: string): void {
    this.logger.error(`S3 ${operation} failed:`, error instanceof Error ? error.message : 'Unknown error');

    this.failureCount++;

    if (this.failureCount >= this.CIRCUIT_BREAKER_THRESHOLD) {
      this.openCircuitBreaker();
    }
  }

  /**
   * Abre o circuit breaker por 60 segundos
   */
  private openCircuitBreaker(): void {
    if (!this.circuitBreakerOpen) {
      this.circuitBreakerOpen = true;
      this.logger.warn(
        `Circuit breaker opened after ${this.failureCount} failures. S3 operations will be skipped for 60 seconds.`,
      );

      // Resetar após 60 segundos
      this.circuitBreakerTimeout = setTimeout(() => {
        this.resetCircuitBreaker();
        this.logger.log('Circuit breaker reset, S3 operations resumed');
      }, 60000);
    }
  }

  /**
   * Reseta o circuit breaker
   */
  private resetCircuitBreaker(): void {
    this.failureCount = 0;
    this.circuitBreakerOpen = false;

    if (this.circuitBreakerTimeout) {
      clearTimeout(this.circuitBreakerTimeout);
      this.circuitBreakerTimeout = null;
    }
  }

  /**
   * Cleanup ao destruir o serviço
   */
  onModuleDestroy(): void {
    if (this.circuitBreakerTimeout) {
      clearTimeout(this.circuitBreakerTimeout);
    }
  }
}
