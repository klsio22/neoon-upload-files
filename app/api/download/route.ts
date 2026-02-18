import { NextRequest, NextResponse } from "next/server"
import fs from "node:fs"
import path from "node:path"
import archiver from "archiver"
import { getResourcesDir, ensureDirExists } from "../upload/utils"

const RESOURCES_DIR = getResourcesDir()
ensureDirExists(RESOURCES_DIR)

export const maxDuration = 300 // 5 minutos para downloads grandes

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filePath = searchParams.get("path")

    if (!filePath) {
      return NextResponse.json({ error: "Path is required" }, { status: 400 })
    }

    const fullPath = path.join(RESOURCES_DIR, filePath)

    // Security: prevent path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    const stats = fs.statSync(fullPath)
    const isFolder = stats.isDirectory()
    
    // Handle folder download as zip
    if (isFolder) {
      return downloadFolderAsZip(fullPath, filePath)
    }

    const fileSize = stats.size
    const filename = path.basename(filePath)
    const range = request.headers.get("range")

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-")
      const start = Number.parseInt(parts[0], 10)
      const end = parts[1] ? Number.parseInt(parts[1], 10) : fileSize - 1
      const chunkSize = end - start + 1

      const stream = fs.createReadStream(fullPath, { start, end })
      const webStream = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk))
          stream.on("end", () => controller.close())
          stream.on("error", (err) => controller.error(err))
        },
      })

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      })
    } else {
      const stream = fs.createReadStream(fullPath)
      const webStream = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk))
          stream.on("end", () => controller.close())
          stream.on("error", (err) => controller.error(err))
        },
      })

      return new NextResponse(webStream, {
        status: 200,
        headers: {
          "Content-Length": String(fileSize),
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Accept-Ranges": "bytes",
        },
      })
    }
  } catch (error) {
    console.error("Download error:", error)
    return NextResponse.json({ error: "Failed to download file" }, { status: 500 })
  }
}

function downloadFolderAsZip(fullPath: string, folderPath: string): NextResponse {
  return new NextResponse(
    new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          const archive = archiver("zip", { zlib: { level: 6 } })
          const folderName = path.basename(fullPath)

          archive.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)))
          archive.on("end", () => controller.close())
          archive.on("error", (err: Error) => {
            console.error("Archive error:", err)
            controller.error(err)
          })

          // Add entire folder to archive
          archive.directory(fullPath, folderName)
          await archive.finalize()
        } catch (err) {
          console.error("Zip creation error:", err)
          controller.error(err)
        }
      },
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${path.basename(folderPath)}.zip"`,
      },
    }
  )
}