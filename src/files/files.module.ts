import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { StorageService } from '../services/storage.service';
import { S3Module } from '../s3/s3.module';

@Module({
  imports: [ConfigModule, S3Module],
  controllers: [FilesController],
  providers: [FilesService, StorageService],
})
export class FilesModule {}
