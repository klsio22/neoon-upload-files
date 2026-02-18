import { NextApiRequest, NextApiResponse } from "next"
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

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const { method } = req

    switch (method) {
      case "GET":
        return handleGet(req, res)
      case "DELETE":
        return handleDelete(req, res)
      case "POST":
        return handlePost(req, res)
      default:
        return res.status(405).json({ error: "Method not allowed" })
    }
  } catch (error) {
    console.error("API error:", error)
    return res
      .status(500)
      .json({ error: error instanceof Error ? error.message : "Unknown error" })
  }
}

function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const { dir = "", limit = "1000", offset = "0" } = req.query
  const pageLimit = Math.min(parseInt(limit as string, 10) || 1000, 10000) // Máximo 10k por página
  const pageOffset = Math.max(parseInt(offset as string, 10) || 0, 0)

  try {
    const fullPath = path.join(RESOURCES_DIR, dir as string)

    // Verifica path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return res.status(403).json({ error: "Access denied" })
    }

    // Cria o diretório se não existir
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true })
    }

    const stat = fs.statSync(fullPath)
    if (!stat.isDirectory()) {
      return res.status(400).json({ error: "Not a directory" })
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true })
    const totalItems = entries.length

    const items: FileItem[] = entries
      .slice(pageOffset, pageOffset + pageLimit)
      .map((entry) => {
        const entryPath = path.join(fullPath, entry.name)
        const entryStat = fs.statSync(entryPath)
        const relativePath = path
          .join(dir as string, entry.name)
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
        if (a.type !== b.type) {
          return a.type === "folder" ? -1 : 1
        }
        return a.name.localeCompare(b.name)
      })

    return res.status(200).json({
      items,
      pagination: {
        total: totalItems,
        limit: pageLimit,
        offset: pageOffset,
        hasMore: pageOffset + pageLimit < totalItems,
      },
    })
  } catch (error) {
    console.error("List error:", error)
    return res
      .status(500)
      .json({ error: error instanceof Error ? error.message : "Failed to list" })
  }
}

function handleDelete(req: NextApiRequest, res: NextApiResponse) {
  const { path: filePath } = req.query

  try {
    if (!filePath || typeof filePath !== "string") {
      return res.status(400).json({ error: "Missing path parameter" })
    }

    const fullPath = path.join(RESOURCES_DIR, filePath)

    // Verifica path traversal
    if (!fullPath.startsWith(RESOURCES_DIR)) {
      return res.status(403).json({ error: "Access denied" })
    }

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "File or folder not found" })
    }

    const stat = fs.statSync(fullPath)

    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true, force: true })
      return res.status(200).json({ message: "Folder deleted successfully" })
    } else {
      fs.unlinkSync(fullPath)
      return res.status(200).json({ message: "File deleted successfully" })
    }
  } catch (error) {
    console.error("Delete error:", error)
    return res
      .status(500)
      .json({ error: error instanceof Error ? error.message : "Failed to delete" })
  }
}

function handlePost(req: NextApiRequest, res: NextApiResponse) {
  const { action } = req.body

  try {
    if (action === "createFolder") {
      const { dir = "", folderName } = req.body

      if (!folderName || typeof folderName !== "string") {
        return res.status(400).json({ error: "Missing folderName" })
      }

      const targetDir = path.join(RESOURCES_DIR, dir as string)
      const newFolderPath = path.join(targetDir, path.basename(folderName))

      // Verifica path traversal
      if (!newFolderPath.startsWith(RESOURCES_DIR)) {
        return res.status(403).json({ error: "Access denied" })
      }

      if (fs.existsSync(newFolderPath)) {
        return res.status(400).json({ error: "Folder already exists" })
      }

      fs.mkdirSync(newFolderPath, { recursive: true })
      return res.status(201).json({ message: "Folder created successfully" })
    }

    return res.status(400).json({ error: "Unknown action" })
  } catch (error) {
    console.error("Post error:", error)
    return res
      .status(500)
      .json({ error: error instanceof Error ? error.message : "Failed to process" })
  }
}
