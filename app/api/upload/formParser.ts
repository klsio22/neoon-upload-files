import { NextRequest } from 'next/server';
import { IncomingForm } from 'formidable';
import { IncomingMessage } from 'node:http';
import { Readable } from 'node:stream';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { FormidableFile } from './fileProcessor';

export interface ParsedForm {
  fields: Record<string, string | string[]>;
  files: Record<string, FormidableFile | FormidableFile[]>;
}

function nextRequestToIncomingMessage(req: NextRequest): IncomingMessage {
  const readable = new Readable();
  readable._read = () => {};

  const incoming = readable as unknown as IncomingMessage;
  incoming.headers = Object.fromEntries(req.headers.entries());
  incoming.method = req.method;
  incoming.url = req.url;

  req
    .arrayBuffer()
    .then((buffer) => {
      readable.push(Buffer.from(buffer));
      readable.push(null);
    })
    .catch((err) => readable.destroy(err));

  return incoming;
}

function createFormParser(tmpDir: string) {
  return new IncomingForm({
    uploadDir: tmpDir,
    keepExtensions: true,
    multiples: true,
    maxFileSize: 1024 * 1024 * 1024, // 1GB por arquivo
    maxTotalFileSize: 20 * 1024 * 1024 * 1024, // 20GB total
    maxFields: 100000,
    maxFiles: 100000,
    allowEmptyFiles: true,
    minFileSize: 0,
  });
}

function logParsedFiles(fileCount: number): void {
  console.log(`✅ Parse finalizado: ${fileCount} arquivos recebidos`);
}

function countFiles(
  files: Record<string, FormidableFile | FormidableFile[]>,
): number {
  let fileCount = 0;

  for (const key in files) {
    const fileArray = Array.isArray(files[key]) ? files[key] : [files[key]];
    fileArray.forEach((f: FormidableFile | undefined) => {
      if (f) {
        fileCount++;
        if (fileCount % 100 === 0) {
          console.log(
            `📦 Processados: ${fileCount} arquivos (último: ${f.originalFilename})`,
          );
        }
      }
    });
  }

  return fileCount;
}

export async function parseForm(
  req: NextRequest,
  tmpBaseDir: string,
): Promise<ParsedForm & { tmpDir: string }> {
  // Use a unique temporary directory per request to avoid concurrent cleanup/race issues
  const uniqueTmp = path.join(tmpBaseDir, crypto.randomUUID());
  if (!fs.existsSync(uniqueTmp)) {
    fs.mkdirSync(uniqueTmp, { recursive: true });
  }

  const form = createFormParser(uniqueTmp);
  const incomingMessage = nextRequestToIncomingMessage(req);

  return new Promise((resolve, reject) => {
    form.parse(incomingMessage, (err: Error | null, fields: Record<string, string | string[]> | object, files: Record<string, FormidableFile | FormidableFile[]> | object) => {
      if (err) {
        console.error('Form parse error:', err);
        reject(new Error(`Form parsing failed: ${err.message}`));
      } else {
        const typedFields = fields as Record<string, string | string[]>;
        const typedFiles = files as Record<string, FormidableFile | FormidableFile[]>;
        const fileCount = countFiles(typedFiles);
        logParsedFiles(fileCount);
        console.log(`📦 Files object keys: ${Object.keys(typedFiles)}`);
        console.log(`📦 Parsed dir field from form: ${JSON.stringify(typedFields.dir)}`);

        resolve({
          fields: typedFields,
          files: typedFiles,
          tmpDir: uniqueTmp,
        });
      }
    });
  });
}
