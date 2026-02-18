import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import os from 'node:os';
import { parseForm } from './formParser';
import { processFiles } from './fileProcessor';
import {
  ensureDirExists,
  getRequestedDir,
  parseFilePathsMap,
  validateUploadDir,
  scheduleTempCleanup,
  getResourcesDir,
} from './utils';

export const maxDuration = 600; // 10 minutos para uploads grandes
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const RESOURCES_DIR = getResourcesDir();
  const tmpBaseDir = path.join(os.tmpdir(), 'neoon-upload-files');
  let usedTmpDir: string | null = null;

  try {
    ensureDirExists(RESOURCES_DIR);

    const parsed = await parseForm(request, tmpBaseDir);
    const { fields, files, tmpDir: tmpUsed } = parsed;
    usedTmpDir = tmpUsed;

    const dir = getRequestedDir(fields);

    let uploadDir = RESOURCES_DIR;
    if (dir) {
      uploadDir = path.join(RESOURCES_DIR, dir);
    }

    if (!validateUploadDir(uploadDir)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    ensureDirExists(uploadDir);

    const filePathsMap = parseFilePathsMap(fields);

    const uploadedCount = processFiles(files, uploadDir, filePathsMap);

    console.log(`✅ Upload finalizado: ${uploadedCount} arquivos processados`);

    if (usedTmpDir) scheduleTempCleanup(usedTmpDir);

    if (uploadedCount === 0) {
      return NextResponse.json(
        {
          error: 'No files were uploaded successfully',
          details: 'Check server logs for details',
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `${uploadedCount} file(s) uploaded successfully`,
      uploadedCount,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Upload error:', error);

    if (usedTmpDir) scheduleTempCleanup(usedTmpDir);

    return NextResponse.json(
      {
        error: 'Failed to upload files',
        details: errorMsg,
        hint: 'Check server console for detailed error information',
      },
      { status: 500 },
    );
  }
}
