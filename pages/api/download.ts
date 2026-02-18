import type { NextApiRequest, NextApiResponse } from "next"
import fs from "node:fs"
import path from "node:path"

const RESOURCES_DIR = path.join(process.cwd(), "public", "resources")

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" })
  }

  try {
    const { path: filePath } = req.query

    if (!filePath || typeof filePath !== "string") {
      return res.status(400).json({ error: "Path is required" })
    }

    const fullPath = path.join(RESOURCES_DIR, filePath)

    // Security: prevent path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return res.status(403).json({ error: "Access denied" })
    }

    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "File not found" })
    }

    // Check if it's a file (not a directory)
    const stats = fs.statSync(fullPath)
    if (stats.isDirectory()) {
      return res.status(400).json({ error: "Cannot download a directory" })
    }

    // Read and stream the file
    const fileBuffer = fs.readFileSync(fullPath)
    res.setHeader("Content-Type", "application/octet-stream")
    res.setHeader("Content-Disposition", `attachment; filename="${path.basename(filePath)}"`)
    res.send(fileBuffer)
  } catch (error) {
    console.error("Download error:", error)
    res.status(500).json({ error: "Failed to download file" })
  }
}
