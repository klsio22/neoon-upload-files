import { NextApiRequest, NextApiResponse } from "next"
import { createRouter } from "next-connect"
import multer, { Multer } from "multer"
import sharp from "sharp"
import crypto from "crypto"
import { uploadFile, isAwsConfigured } from "../../server/s3"

interface MulterRequest extends NextApiRequest {
  file?: Express.Multer.File
}

const storage = multer.memoryStorage()
const upload: Multer = multer({ storage })

const generateFileName = (bytes: number = 32): string =>
  crypto.randomBytes(bytes).toString("hex")

const router = createRouter<MulterRequest, NextApiResponse>()

router.post(
  upload.single("file") as any,
  async (req: MulterRequest, res: NextApiResponse) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" })
      }

      const { prefix = "" } = req.query
      const fileName = generateFileName()
      const fileKey = prefix ? `${prefix}${fileName}` : fileName

      // Resize and process image with sharp
      const fileBuffer = await sharp(req.file.buffer)
        .resize({ height: 1920, width: 1080, fit: "contain" })
        .toBuffer()

      // Upload to S3 (if configured) or just store metadata
      await uploadFile(fileBuffer, fileKey, req.file.mimetype)

      const response = {
        success: true,
        fileName,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: fileBuffer.length,
        awsConfigured: isAwsConfigured(),
      }

      return res.status(201).json(response)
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
