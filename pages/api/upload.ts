import { NextApiRequest, NextApiResponse } from "next"
import { createRouter } from "next-connect"
import multer, { Multer } from "multer"
import sharp from "sharp"
import { uploadFile, isAwsConfigured } from "../../server/s3"

interface MulterRequest extends NextApiRequest {
  file?: Express.Multer.File
}

const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "image/tiff",
  "image/bmp",
]

const storage = multer.memoryStorage()
const upload: Multer = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB max
})

const router = createRouter<MulterRequest, NextApiResponse>()

router.post(
  upload.single("file") as any,
  async (req: MulterRequest, res: NextApiResponse) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" })
      }

      const { prefix = "" } = req.query
      // Preserve the original filename
      const originalName = req.file.originalname
      const fileKey = prefix ? `${prefix}${originalName}` : originalName

      let fileBuffer: Buffer

      // Only process images with sharp, pass other files through directly
      if (IMAGE_MIME_TYPES.includes(req.file.mimetype)) {
        fileBuffer = await sharp(req.file.buffer)
          .resize({ height: 1920, width: 1080, fit: "inside", withoutEnlargement: true })
          .toBuffer()
      } else {
        fileBuffer = req.file.buffer
      }

      await uploadFile(fileBuffer, fileKey, req.file.mimetype)

      return res.status(201).json({
        success: true,
        fileName: originalName,
        originalName,
        mimetype: req.file.mimetype,
        size: fileBuffer.length,
        awsConfigured: isAwsConfigured(),
      })
    } catch (error) {
      console.error("Upload error:", error)
      return res.status(500).json({
        error: "Upload failed",
        details:
          error instanceof Error ? error.message : "Unknown error occurred",
      })
    }
  }
)

router.get((_req: MulterRequest, res: NextApiResponse) => {
  return res.status(200).json({
    message: "Upload API ready",
    awsConfigured: isAwsConfigured(),
  })
})

export const config = {
  api: {
    bodyParser: false,
  },
}

export default router.handler({
  onError: (err: any, _req, res) => {
    console.error(err?.stack || err)
    res.status(500).json({
      error: "Internal server error",
      message: err instanceof Error ? err.message : "Unknown error",
    })
  },
  onNoMatch: (_req, res) => {
    res.status(404).json({ error: "Endpoint not found" })
  },
})
