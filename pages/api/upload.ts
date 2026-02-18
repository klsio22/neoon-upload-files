import type { NextApiRequest, NextApiResponse } from "next"
import fs from "fs"
import path from "path"
import { IncomingForm } from "formidable"

const RESOURCES_DIR = path.join(process.cwd(), "public", "resources")

// Aumentar limite para 1GB por arquivo, 100GB total e timeout para uploads muito grandes
export const config = {
  api: {
    bodyParser: false,
    responseLimit: "100gb",
  },
  maxDuration: 600, // 10 minutos para uploads gigantescos
}

async function parseForm(
  req: NextApiRequest
): Promise<{ fields: any; files: any }> {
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
    maxFields: 100000, // Muitos campos para muitos arquivos
    maxFiles: 100000, // Suporta até 100k arquivos
    allowEmptyFiles: true, // Permitir arquivos vazios
    minFileSize: 0, // Aceitar arquivos com 0 bytes
  })

  return new Promise((resolve, reject) => {
    form.parse(req, (err, fields, files) => {
      if (err) {
        console.error("Form parse error:", err)
        reject(new Error(`Form parsing failed: ${err.message}`))
      } else {
        // Add formidable file metadata to our objects
        const enrichedFiles = files
        let fileCount = 0
        let emptyCount = 0
        for (const key in enrichedFiles) {
          const fileArray = Array.isArray(enrichedFiles[key]) 
            ? enrichedFiles[key] 
            : [enrichedFiles[key]]
          
          // Log file information for debugging
          fileArray.forEach((f: any) => {
            if (f) {
              fileCount++
              if (f.size === 0) {
                emptyCount++
              }
              // Log apenas a cada 100 arquivos para não poluir console
              if (fileCount % 100 === 0) {
                console.log(`📦 Processados: ${fileCount} arquivos (último: ${f.originalFilename})`)
              }
            }
          })
        }
        console.log(`✅ Parse finalizado: ${fileCount} arquivos recebidos (${emptyCount} vazios)`)
        resolve({ fields, files: enrichedFiles })
      }
    })
  })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  let uploadedCount = 0
  const tmpDir = path.join(RESOURCES_DIR, ".tmp")

  try {
    // Ensure resources directory exists
    if (!fs.existsSync(RESOURCES_DIR)) {
      fs.mkdirSync(RESOURCES_DIR, { recursive: true })
    }

    const { fields, files } = await parseForm(req)
    const dir = Array.isArray(fields.dir) ? fields.dir[0] : (fields.dir as string) || ""

    let uploadDir = RESOURCES_DIR
    if (dir) {
      uploadDir = path.join(RESOURCES_DIR, dir)
    }

    // Security: prevent path traversal
    if (!uploadDir.startsWith(RESOURCES_DIR)) {
      return res.status(403).json({ error: "Access denied" })
    }

    // Create upload directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    // Parse file paths metadata
    let filePathsMap: { [key: string]: string } = {}
    if (fields.filePaths) {
      try {
        const filePathsStr = Array.isArray(fields.filePaths) ? fields.filePaths[0] : fields.filePaths
        filePathsMap = JSON.parse(filePathsStr as string)
      } catch (e) {
        console.warn("⚠️ Could not parse filePaths metadata", e)
      }
    }

    // Process uploaded files
    let fileIndex = 0
    for (const fileKey in files) {
      const fileArray = Array.isArray(files[fileKey]) ? files[fileKey] : [files[fileKey]]

      for (let idx = 0; idx < fileArray.length; idx++) {
        const file = fileArray[idx]
        try {
          // Check if file object exists and has a filepath
          if (!file || !file.filepath) {
            console.warn(`⚠️ Skipping invalid file object at index ${idx}`)
            fileIndex++
            continue
          }

          // Get the relative path from metadata (sent by frontend)
          // Format: "parentFolder/subfolder/file.txt"
          let relativePath = filePathsMap[fileIndex.toString()] || file.originalFilename || file.newFilename
          fileIndex++
          
          // Normalize path (remove leading/trailing slashes)
          relativePath = relativePath.replace(/^\/+|\/+$/g, '')
          
          // Build the final path: uploadDir + relativePath
          let finalPath = path.join(uploadDir, relativePath)
          
          // Security: ensure final path is still within RESOURCES_DIR
          if (!finalPath.startsWith(RESOURCES_DIR)) {
            console.warn(`Security violation: trying to write outside RESOURCES_DIR: ${finalPath}`)
            continue
          }
          
          // Create all nested directories (parent to child)
          const finalDir = path.dirname(finalPath)
          if (!fs.existsSync(finalDir)) {
            fs.mkdirSync(finalDir, { recursive: true })
            console.log(`📁 Created directory: ${finalDir}`)
          }

          // Move file from temp location to final location
          // Works with empty files too, since formidable creates them in temp
          fs.renameSync(file.filepath, finalPath)
          uploadedCount++
          
          // Log file info
          const sizeKB = (file.size / 1024).toFixed(2)
          console.log(`✓ Uploaded: ${relativePath} (${sizeKB}KB)`)
          
          // Log progress a cada 100 arquivos
          if (uploadedCount % 100 === 0) {
            console.log(`⏳ Processados: ${uploadedCount} arquivos...`)
          }
        } catch (fileError) {
          console.error(`Failed to process file ${file?.originalFilename}:`, fileError)
          // Continue with next file instead of failing entire upload
        }
      }
    }

    console.log(`✅ Upload finalizado: ${uploadedCount} arquivos processados`)

    // Clean up temp directory asynchronously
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
      return res.status(400).json({ 
        error: "No files were uploaded successfully",
        details: "Check server logs for details"
      })
    }

    res.status(200).json({
      success: true,
      message: `${uploadedCount} file(s) uploaded successfully`,
      uploadedCount,
    })
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error("Upload error:", error)
    console.error("Stack:", error instanceof Error ? error.stack : "")
    
    // Clean up temp directory asynchronously on error
    setImmediate(() => {
      if (fs.existsSync(tmpDir)) {
        try {
          fs.rmSync(tmpDir, { recursive: true, force: true })
        } catch (e) {
          console.error("Failed to cleanup temp files:", e)
        }
      }
    })

    // Return more detailed error message for debugging
    res.status(500).json({ 
      error: "Failed to upload files",
      details: errorMsg,
      hint: "Check server console for detailed error information"
    })
  }
}
