import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"
import { IncomingForm } from "formidable"
import { IncomingMessage } from "http"
import { Readable } from "stream"

const RESOURCES_DIR = path.join(process.cwd(), "public", "resources")

export const maxDuration = 600 // 10 minutos para uploads grandes

// Desabilitar o body parser do Next.js para usar formidable
export const dynamic = "force-dynamic"

function nextRequestToIncomingMessage(req: NextRequest): IncomingMessage {
  const readable = new Readable()
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  readable._read = () => {}

  const incoming = readable as unknown as IncomingMessage
  incoming.headers = Object.fromEntries(req.headers.entries())
  incoming.method = req.method
  incoming.url = req.url

  req
    .arrayBuffer()
    .then((buffer) => {
      readable.push(Buffer.from(buffer))
      readable.push(null)
    })
    .catch((err) => readable.destroy(err))

  return incoming
}

async function parseForm(
  req: NextRequest
): Promise<{ fields: Record<string, string | string[]>; files: Record<string, any> }> {
  const tmpDir = path.join(RESOURCES_DIR, ".tmp")
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true })
  }

  const form = new IncomingForm({
    uploadDir: tmpDir,
    keepExtensions: true,
    multiples: true,
    maxFileSize: 1024 * 1024 * 1024, // 1GB por arquivo
    maxTotalFileSize: 20 * 1024 * 1024 * 1024, // 20GB total
    maxFields: 100000,
    maxFiles: 100000,
    allowEmptyFiles: true,
    minFileSize: 0,
  })

  const incomingMessage = nextRequestToIncomingMessage(req)

  return new Promise((resolve, reject) => {
    form.parse(incomingMessage, (err, fields, files) => {
      if (err) {
        console.error("Form parse error:", err)
        reject(new Error(`Form parsing failed: ${err.message}`))
      } else {
        let fileCount = 0
        for (const key in files) {
          const fileArray = Array.isArray(files[key]) ? files[key] : [files[key]]
          fileArray.forEach((f: any) => {
            if (f) {
              fileCount++
              if (fileCount % 100 === 0) {
                console.log(`📦 Processados: ${fileCount} arquivos (último: ${f.originalFilename})`)
              }
            }
          })
        }
        console.log(`✅ Parse finalizado: ${fileCount} arquivos recebidos`)
        resolve({ fields: fields as any, files })
      }
    })
  })
}

export async function POST(request: NextRequest) {
  let uploadedCount = 0
  const tmpDir = path.join(RESOURCES_DIR, ".tmp")

  try {
    if (!fs.existsSync(RESOURCES_DIR)) {
      fs.mkdirSync(RESOURCES_DIR, { recursive: true })
    }

    const { fields, files } = await parseForm(request)
    const dir = Array.isArray(fields.dir) ? fields.dir[0] : (fields.dir as string) || ""

    let uploadDir = RESOURCES_DIR
    if (dir) {
      uploadDir = path.join(RESOURCES_DIR, dir)
    }

    if (!uploadDir.startsWith(RESOURCES_DIR)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    // Parse file paths metadata
    let filePathsMap: { [key: string]: string } = {}
    if (fields.filePaths) {
      try {
        const filePathsStr = Array.isArray(fields.filePaths)
          ? fields.filePaths[0]
          : fields.filePaths
        filePathsMap = JSON.parse(filePathsStr as string)
      } catch (e) {
        console.warn("⚠️ Could not parse filePaths metadata", e)
      }
    }

    let fileIndex = 0
    for (const fileKey in files) {
      const fileArray = Array.isArray(files[fileKey]) ? files[fileKey] : [files[fileKey]]

      for (let idx = 0; idx < fileArray.length; idx++) {
        const file = fileArray[idx]
        try {
          if (!file || !file.filepath) {
            console.warn(`⚠️ Skipping invalid file object at index ${idx}`)
            fileIndex++
            continue
          }

          let relativePath =
            filePathsMap[fileIndex.toString()] ||
            file.originalFilename ||
            file.newFilename
          fileIndex++

          relativePath = relativePath.replace(/^\/+|\/+$/g, "")

          let finalPath = path.join(uploadDir, relativePath)

          if (!finalPath.startsWith(RESOURCES_DIR)) {
            console.warn(`Security violation: trying to write outside RESOURCES_DIR: ${finalPath}`)
            continue
          }

          const finalDir = path.dirname(finalPath)
          if (!fs.existsSync(finalDir)) {
            fs.mkdirSync(finalDir, { recursive: true })
          }

          fs.renameSync(file.filepath, finalPath)
          uploadedCount++

          const sizeKB = (file.size / 1024).toFixed(2)
          console.log(`✓ Uploaded: ${relativePath} (${sizeKB}KB)`)

          if (uploadedCount % 100 === 0) {
            console.log(`⏳ Processados: ${uploadedCount} arquivos...`)
          }
        } catch (fileError) {
          console.error(`Failed to process file ${file?.originalFilename}:`, fileError)
        }
      }
    }

    console.log(`✅ Upload finalizado: ${uploadedCount} arquivos processados`)

    setImmediate(() => {
      if (fs.existsSync(tmpDir)) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true })
          console.log(`🧹 Diretório temporário limpado`)
        } catch (e) {
          console.error("Warning: Failed to cleanup temp files:", e)
        }
      }
    })

    if (uploadedCount === 0) {
      return NextResponse.json(
        {
          error: "No files were uploaded successfully",
          details: "Check server logs for details",
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `${uploadedCount} file(s) uploaded successfully`,
      uploadedCount,
    })
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error("Upload error:", error)

    setImmediate(() => {
      if (fs.existsSync(tmpDir)) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true })
        } catch (e) {
          console.error("Failed to cleanup temp files:", e)
        }
      }
    })

    return NextResponse.json(
      {
        error: "Failed to upload files",
        details: errorMsg,
        hint: "Check server console for detailed error information",
      },
      { status: 500 }
    )
  }
}
