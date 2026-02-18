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
      console.log(`⚠️ Cross-device detected, using copy+unlink instead of rename`);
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
  const sizeKB = (fileSize / 1024).toFixed(2);
  console.log(`✓ Uploaded: ${relativePath} (${sizeKB}KB)`);

  if (uploadedCount % 100 === 0) {
    console.log(`⏳ Processados: ${uploadedCount} arquivos...`);
  }
}

export function processFile(
  file: FormidableFile | undefined,
  context: FileProcessingContext,
  fileIndex: number,
): boolean {
  if (!file?.filepath) {
    console.warn(`⚠️ Skipping invalid file object at index ${fileIndex}`);
    return false;
  }

  try {
    console.log(`🔍 File object: filename=${file.originalFilename}, filepath=${file.filepath}`);
    const relativePath = getRelativePath(file, context.filePathsMap, fileIndex);
    console.log(`📍 Relative path: ${relativePath}`);
    const finalPath = path.join(context.uploadDir, relativePath);
    console.log(`📍 Final path: ${finalPath}`);

    if (!validateFinalPath(finalPath)) {
      console.warn(`❌ Final path validation failed for: ${finalPath}`);
      return false;
    }

    console.log(`🚀 About to move file from ${file.filepath} to ${finalPath}`);
    processFileMove(file, finalPath);
    logFileUpload(relativePath, file.size, fileIndex + 1);
    console.log(`✨ File successfully moved and logged`);

    return true;
  } catch (fileError) {
    console.error(`Failed to process file ${file?.originalFilename}:`, fileError);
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

  console.log(`📂 Processing files. uploadDir: ${uploadDir}`);
  console.log(`📊 File keys in batch: ${Object.keys(files).length}`);
  console.log(`🗂️ filePathsMap: ${JSON.stringify(filePathsMap)}`);

  const context: FileProcessingContext = {
    uploadDir,
    filePathsMap,
    fileIndex: 0,
  };

  for (const fileKey in files) {
    const fileArray = Array.isArray(files[fileKey])
      ? files[fileKey]
      : [files[fileKey]];

    console.log(`🔑 Processing fileKey: ${fileKey}, array length: ${fileArray.length}`);

    for (const file of fileArray) {
      console.log(`📄 Processing file at index ${fileIndex}: ${(file as FormidableFile | undefined)?.originalFilename || 'unknown'}`);
      const wasProcessed = processFile(file as FormidableFile | undefined, context, fileIndex);
      if (wasProcessed) {
        uploadedCount++;
        console.log(`✅ File processed successfully. Total uploaded: ${uploadedCount}`);
      } else {
        console.warn(`❌ File at index ${fileIndex} failed to process`);
      }
      fileIndex++;
    }
  }

  console.log(`🏁 Finished processing files. Total uploaded: ${uploadedCount}`);
  return uploadedCount;
}
