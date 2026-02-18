import type { NextApiRequest, NextApiResponse } from "next"
import fs from "node:fs"
import path from "node:path"

const RESOURCES_DIR = path.join(process.cwd(), "public", "resources")

export const config = {
  maxDuration: 300, // 5 minutos para downloads grandes
}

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
    if (!stats.isFile()) {
      return res.status(400).json({ error: "Cannot download a directory" })
    }

    const fileSize = stats.size
    const filename = path.basename(filePath)

    // Suporte para range requests (para downloads retomáveis)
    const range = req.headers.range
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-")
      const start = parseInt(parts[0], 10)
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
      const chunkSize = end - start + 1

      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
      })

      const stream = fs.createReadStream(fullPath, { start, end })
      stream.pipe(res)
    } else {
      // Download completo com streaming (não carrega tudo em memória)
      res.writeHead(200, {
        "Content-Length": fileSize,
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Accept-Ranges": "bytes",
      })

      const stream = fs.createReadStream(fullPath)
      stream.pipe(res)

      stream.on("error", (error) => {
        console.error("Stream error:", error)
        res.status(500).json({ error: "Failed to download file" })
      })
    }
  } catch (error) {
    console.error("Download error:", error)
    res.status(500).json({ error: "Failed to download file" })
  }
}
