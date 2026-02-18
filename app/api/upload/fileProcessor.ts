import fs from 'node:fs';
import path from 'node:path';
import { validateFinalPath, ensureDirExists } from './utils';

export interface FormidableFile {
  filepath: string;
  originalFilename: string | null;
  newFilename: string;
  size: number;
}

export interface FileProcessingContext {
  uploadDir: string;
  filePathsMap: Record<string, string>;
  fileIndex: number;
}

function getRelativePath(
  file: FormidableFile,
  filePathsMap: Record<string, string>,
  fileIndex: number,
): string {
  const relativePath =
    filePathsMap[fileIndex.toString()] ||
    file.originalFilename ||
    file.newFilename;

  return relativePath.replace(/^\/+|\/+$/g, '');
}

function processFileMove(
  file: FormidableFile,
  finalPath: string,
): void {
  const finalDir = path.dirname(finalPath);
  ensureDirExists(finalDir);
  
  try {
    // Try fast rename first (same filesystem)
    fs.renameSync(file.filepath, finalPath);
  } catch (err: unknown) {
    // EXDEV = cross-device link error (different filesystems)
    // Fall back to copy + unlink
    const error = err as { code?: string };
    if (error?.code === 'EXDEV') {
      fs.copyFileSync(file.filepath, finalPath);
      fs.unlinkSync(file.filepath);
    } else {
      throw err;
    }
  }
}

function logFileUpload(
  relativePath: string,
  fileSize: number,
  uploadedCount: number,
): void {
  // Only log progress every 100 files
  if (uploadedCount % 100 === 0) {
    console.log(`Progress: ${uploadedCount} files processed...`);
  }
}

export function processFile(
  file: FormidableFile | undefined,
  context: FileProcessingContext,
  fileIndex: number,
): boolean {
  if (!file?.filepath) {
    return false;
  }

  try {
    const relativePath = getRelativePath(file, context.filePathsMap, fileIndex);
    const finalPath = path.join(context.uploadDir, relativePath);

    if (!validateFinalPath(finalPath)) {
      console.error(`Error: Invalid file path for: ${finalPath}`);
      return false;
    }

    processFileMove(file, finalPath);
    logFileUpload(relativePath, file.size, fileIndex + 1);

    return true;
  } catch (fileError) {
    console.error(`Error processing file ${file?.originalFilename}:`, fileError);
    return false;
  }
}

export function processFiles(
  files: Record<string, FormidableFile | FormidableFile[]>,
  uploadDir: string,
  filePathsMap: Record<string, string>,
): number {
  let uploadedCount = 0;
  let fileIndex = 0;

  const context: FileProcessingContext = {
    uploadDir,
    filePathsMap,
    fileIndex: 0,
  };

  for (const fileKey in files) {
    const fileArray = Array.isArray(files[fileKey])
      ? files[fileKey]
      : [files[fileKey]];

    for (const file of fileArray) {
      const wasProcessed = processFile(file as FormidableFile | undefined, context, fileIndex);
      if (wasProcessed) {
        uploadedCount++;
      }
      fileIndex++;
    }
  }

  return uploadedCount;
}
