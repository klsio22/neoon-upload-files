import type { NextApiRequest, NextApiResponse } from "next"
import fs from "fs"
import path from "path"
import { IncomingForm } from "formidable"

const RESOURCES_DIR = path.join(process.cwd(), "public", "resources")

export const config = {
  api: {
    bodyParser: false,
  },
}

async function parseForm(
  req: NextApiRequest
): Promise<{ fields: any; files: any }> {
  const form = new IncomingForm({
    uploadDir: RESOURCES_DIR,
    keepExtensions: true,
    multiples: true,
  })

  return new Promise((resolve, reject) => {
    form.parse(req, (err, fields, files) => {
      if (err) reject(err)
      else resolve({ fields: fields as any, files: files as any })
    })
  })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" })
  }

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

    let uploadedCount = 0

    // Move files to the upload directory, preserving relative paths for folder uploads
    for (const fileKey in files) {
      const fileArray = Array.isArray(files[fileKey]) ? files[fileKey] : [files[fileKey]]

      for (const file of fileArray) {
        let fileName = file.originalFilename || path.basename(file.filepath)
        let finalPath = path.join(uploadDir, fileName)

        // Support for webkitRelativePath - preserve folder structure
        if (file.webkitRelativePath) {
          const relativePath = file.webkitRelativePath.split("/").slice(0, -1).join("/")
          if (relativePath) {
            const nestedDir = path.join(uploadDir, relativePath)
            if (!fs.existsSync(nestedDir)) {
              fs.mkdirSync(nestedDir, { recursive: true })
            }
            finalPath = path.join(nestedDir, path.basename(fileName))
          }
        }

        // Security: prevent path traversal
        if (!finalPath.startsWith(RESOURCES_DIR)) {
          return res.status(403).json({ error: "Access denied" })
        }

        // Move file from temp location to final location
        fs.renameSync(file.filepath, finalPath)
        uploadedCount++
      }
    }

    res.status(200).json({
      success: true,
      message: `${uploadedCount} file(s) uploaded successfully`,
      uploadedCount,
    })
  } catch (error) {
    console.error("Upload error:", error)
    res.status(500).json({ error: "Failed to upload files" })
  }
}
