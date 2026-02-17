import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  StreamableFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { FilesService } from './files.service';
import { UploadFileDto } from './dto/file-operation.dto';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('health')
  async healthCheck() {
    return this.filesService.healthCheck();
  }

  @Get('list')
  listFiles(@Query('path') path?: string) {
    return this.filesService.listFiles(path);
  }

  @Get('metadata/:fileId')
  getMetadata(@Param('fileId') fileId: string) {
    const filePath = fileId.replace(/--/g, '/');
    return this.filesService.getFileMetadata(filePath);
  }

  @Get('download/:fileId')
  downloadFile(@Param('fileId') fileId: string, @Res({ passthrough: true }) res: Response) {
    const filePath = fileId.replace(/--/g, '/');
    const metadata = this.filesService.getFileMetadata(filePath);

    if (metadata.isDirectory) {
      throw new BadRequestException('Cannot download a directory');
    }

    const stream = this.filesService.createReadStream(filePath);

    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${metadata.path.split('/').pop()}"`,
    });

    return new StreamableFile(stream);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(@UploadedFile() file: Express.Multer.File, @Body() dto: UploadFileDto) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const filePath = dto.path || file.originalname;
    return this.filesService.uploadFile(filePath, file.buffer);
  }

  @Delete(':fileId')
  deleteFile(@Param('fileId') fileId: string) {
    const filePath = fileId.replace(/--/g, '/');
    return this.filesService.deleteFile(filePath);
  }
}
