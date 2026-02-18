import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_EXTERNAL_DIR = path.resolve(process.cwd(), '..', 'resources');
const RESOURCES_DIR = process.env.NEOON_RESOURCES_DIR
  ? path.resolve(process.env.NEOON_RESOURCES_DIR)
  : DEFAULT_EXTERNAL_DIR;

export function ensureDirExists(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export function getRequestedDir(
  fields: Record<string, string | string[]>,
): string {
  const dirField = fields.dir;
  if (Array.isArray(dirField)) return dirField[0] ?? '';
  if (typeof dirField === 'string') return dirField;
  return '';
}

export function parseFilePathsMap(
  fields: Record<string, string | string[]>,
): Record<string, string> {
  let filePathsMap: Record<string, string> = {};
  if (!fields.filePaths) return filePathsMap;

  try {
    const filePathsStr = Array.isArray(fields.filePaths)
      ? fields.filePaths[0]
      : fields.filePaths;
    if (typeof filePathsStr === 'string' && filePathsStr.length) {
      filePathsMap = JSON.parse(filePathsStr);
    } else {
      console.warn('⚠️ filePaths metadata is not a valid string', filePathsStr);
    }
  } catch (e) {
    console.warn('⚠️ Could not parse filePaths metadata', e);
  }
  return filePathsMap;
}

export function validateUploadDir(uploadDir: string): boolean {
  if (!uploadDir.startsWith(RESOURCES_DIR)) {
    console.warn(`Security violation: uploadDir outside RESOURCES_DIR: ${uploadDir}`);
    return false;
  }
  return true;
}

export function validateFinalPath(finalPath: string): boolean {
  if (!finalPath.startsWith(RESOURCES_DIR)) {
    console.warn(
      `Security violation: trying to write outside RESOURCES_DIR: ${finalPath}`,
    );
    return false;
  }
  return true;
}

export function scheduleTempCleanup(tmpDir: string): void {
  setImmediate(() => {
    if (fs.existsSync(tmpDir)) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
        console.log(`🧹 Diretório temporário limpado`);
      } catch (e) {
        console.error('Warning: Failed to cleanup temp files:', e);
      }
    }
  });
}

export function getResourcesDir(): string {
  // Ensure the resources dir exists and return the absolute path
  try {
    ensureDirExists(RESOURCES_DIR)
  } catch (e) {
    console.error('Failed to ensure resources directory exists:', e)
  }

  return RESOURCES_DIR
}
