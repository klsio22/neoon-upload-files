import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class FilePathDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9/_.-]+$/, {
    message: 'Path contains invalid characters',
  })
  path: string;
}

export class UploadFileDto {
  @IsString()
  @Matches(/^[a-zA-Z0-9/_.-]*$/, {
    message: 'Path contains invalid characters',
  })
  path?: string;
}
