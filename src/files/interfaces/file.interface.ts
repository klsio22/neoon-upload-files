export interface FileMetadata {
  path: string;
  size: number;
  mtime: number;
  isDirectory: boolean;
  extensions?: string;
}

export interface UploadResult {
  path: string;
  size: number;
  uploadedAt: string;
}

export interface DeleteResult {
  path: string;
  deletedAt: string;
}

export interface HealthCheckResult {
  status: 'ok' | 'degraded' | 'error';
  timestamp: string;
  localStorage: {
    available: boolean;
    path: string;
  };
  s3: {
    available: boolean;
    bucket: string;
  };
}
