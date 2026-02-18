import { NextRequest, NextResponse } from "next/server"
import fs from "fs"
import path from "path"

const RESOURCES_DIR = path.resolve(process.cwd(), "public/resources")

// Garante que a pasta existe
if (!fs.existsSync(RESOURCES_DIR)) {
  fs.mkdirSync(RESOURCES_DIR, { recursive: true })
}

interface FileItem {
  name: string
  path: string
  type: "file" | "folder"
  size?: number
  modified?: Date
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const dir = searchParams.get("dir") ?? ""
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "1000", 10) || 1000, 10000)
  const offset = Math.max(parseInt(searchParams.get("offset") ?? "0", 10) || 0, 0)

  try {
    const fullPath = path.join(RESOURCES_DIR, dir)

    // Verifica path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    // Cria o diretório se não existir
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true })
    }

    const stat = fs.statSync(fullPath)
    if (!stat.isDirectory()) {
      return NextResponse.json({ error: "Not a directory" }, { status: 400 })
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true })
    const totalItems = entries.length

    const items: FileItem[] = entries
      .slice(offset, offset + limit)
      .map((entry) => {
        const entryPath = path.join(fullPath, entry.name)
        const entryStat = fs.statSync(entryPath)
        const relativePath = path
          .join(dir, entry.name)
          .replace(/\\/g, "/")

        return {
          name: entry.name,
          path: relativePath,
          type: entry.isDirectory() ? ("folder" as const) : ("file" as const),
          size: entry.isFile() ? entryStat.size : undefined,
          modified: entryStat.mtime,
        }
      })
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === "folder" ? -1 : 1
        return a.name.localeCompare(b.name)
      })

    return NextResponse.json({
      items,
      pagination: {
        total: totalItems,
        limit,
        offset,
        hasMore: offset + limit < totalItems,
      },
    })
  } catch (error) {
    console.error("List error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list" },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const filePath = searchParams.get("path")

  try {
    if (!filePath) {
      return NextResponse.json({ error: "Missing path parameter" }, { status: 400 })
    }

    const fullPath = path.join(RESOURCES_DIR, filePath)

    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: "File or folder not found" }, { status: 404 })
    }

    const stat = fs.statSync(fullPath)

    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true })
      return NextResponse.json({ message: "Folder deleted successfully" })
    } else {
      fs.unlinkSync(fullPath)
      return NextResponse.json({ message: "File deleted successfully" })
    }
  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === "createFolder") {
      const { dir = "", folderName } = body

      if (!folderName || typeof folderName !== "string") {
        return NextResponse.json({ error: "Missing folderName" }, { status: 400 })
      }

      const targetDir = path.join(RESOURCES_DIR, dir)
      const newFolderPath = path.join(targetDir, path.basename(folderName))

      if (!newFolderPath.startsWith(RESOURCES_DIR)) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
      }

      if (fs.existsSync(newFolderPath)) {
        return NextResponse.json({ error: "Folder already exists" }, { status: 400 })
      }

      fs.mkdirSync(newFolderPath, { recursive: true })
      return NextResponse.json({ message: "Folder created successfully" }, { status: 201 })
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  } catch (error) {
    console.error("Post error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process" },
      { status: 500 }
    )
  }
}
